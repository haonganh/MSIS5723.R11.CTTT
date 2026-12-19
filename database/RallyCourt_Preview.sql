-- RALLY COURT | SQL Server | Bản xem trước theo mục 3.6
-- Chạy toàn bộ file trong SSMS trên máy phát triển có quyền tạo database.
-- Tạo mới RallyCourt_Preview. Không DROP, không ghi đè hoặc nạp lại dữ liệu.
-- Thời gian mẫu tính theo giờ Việt Nam. Chỉ dùng tài khoản giả lập cho demo.
USE master;
GO
IF DB_ID(N'RallyCourt_Preview') IS NULL
    EXEC(N'CREATE DATABASE [RallyCourt_Preview]');
GO
USE [RallyCourt_Preview];
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'RallyCourt_Preview'
    THROW 51000, N'Không ở đúng database. Dừng chạy.', 1;
IF EXISTS (SELECT 1 FROM sys.tables WHERE is_ms_shipped = 0)
    THROW 51001, N'Database đã có bảng. Dừng để bảo toàn dữ liệu. Có thể chạy riêng phần 4.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    -- 1. Tài khoản, sân và quy tắc giá
    -- Đề xuất dùng Active / Inactive. Đăng ký công khai luôn gán Customer ở Backend.
    CREATE TABLE dbo.USER_ACCOUNT (
        accountId    VARCHAR(20)   NOT NULL CONSTRAINT PK_UserAccount PRIMARY KEY,
        username     VARCHAR(50)   NOT NULL CONSTRAINT UQ_Username UNIQUE,
        passwordHash VARCHAR(255)  NOT NULL,
        [name]       NVARCHAR(100) NOT NULL,
        email        VARCHAR(100)  NOT NULL,
        phone        VARCHAR(15)   NOT NULL,
        [role]       VARCHAR(30)   NOT NULL CONSTRAINT DF_UserRole DEFAULT 'Customer',
        [status]     VARCHAR(20)   NOT NULL CONSTRAINT DF_UserStatus DEFAULT 'Active',
        CONSTRAINT CK_UserRole CHECK ([role] IN ('Customer','Reception Staff','Manager')),
        CONSTRAINT CK_UserStatus CHECK ([status] IN ('Active','Inactive'))
    );

    CREATE TABLE dbo.COURT (
        courtCode   VARCHAR(20)   NOT NULL CONSTRAINT PK_Court PRIMARY KEY,
        [name]      NVARCHAR(100) NOT NULL,
        openingTime TIME          NOT NULL,
        closingTime TIME          NOT NULL,
        [status]    VARCHAR(30)   NOT NULL CONSTRAINT DF_CourtStatus DEFAULT 'Active',
        CONSTRAINT CK_CourtHours CHECK (openingTime < closingTime),
        CONSTRAINT CK_CourtStatus CHECK ([status] IN ('Active','Under Maintenance'))
    );

    -- Bảng giá chung cho các sân. Bản demo dùng 2 loại ngày, chưa tách ngày lễ.
    CREATE TABLE dbo.RENTAL_PRICE (
        ruleId        VARCHAR(20)   NOT NULL CONSTRAINT PK_RentalPrice PRIMARY KEY,
        dayType       VARCHAR(20)   NOT NULL,
        startTime     TIME          NOT NULL,
        endTime       TIME          NOT NULL,
        hourlyRate    DECIMAL(12,2) NOT NULL,
        effectiveDate DATE          NOT NULL,
        CONSTRAINT CK_PriceDay CHECK (dayType IN ('Weekday','Weekend')),
        CONSTRAINT CK_PriceHours CHECK (startTime < endTime),
        CONSTRAINT CK_Rate CHECK (hourlyRate > 0),
        CONSTRAINT UQ_PriceRule UNIQUE (dayType, effectiveDate, startTime, endTime)
    );

    -- 2. Một booking thuộc một khách và một sân. Giá đã chốt không đổi theo bảng giá mới.
    CREATE TABLE dbo.BOOKING (
        bookingId     VARCHAR(20)   NOT NULL CONSTRAINT PK_Booking PRIMARY KEY,
        customerId    VARCHAR(20)   NOT NULL,
        courtCode     VARCHAR(20)   NOT NULL,
        startDateTime DATETIME      NOT NULL,
        endDateTime   DATETIME      NOT NULL,
        quotedPrice   DECIMAL(12,2) NOT NULL,
        [status]      VARCHAR(20)   NOT NULL CONSTRAINT DF_BookingStatus DEFAULT 'Pending',
        arrivedAt     DATETIME      NULL,
        requestStatus VARCHAR(30)   NULL,
        submittedAt   DATETIME      NULL,
        category      VARCHAR(20)   NULL,
        reason        NVARCHAR(255) NULL,
        CONSTRAINT FK_BookingCustomer FOREIGN KEY (customerId) REFERENCES dbo.USER_ACCOUNT(accountId),
        CONSTRAINT FK_BookingCourt FOREIGN KEY (courtCode) REFERENCES dbo.COURT(courtCode),
        CONSTRAINT CK_BookingTime CHECK (startDateTime < endDateTime),
        CONSTRAINT CK_Quote CHECK (quotedPrice > 0),
        CONSTRAINT CK_BookingStatus CHECK ([status] IN
            ('Pending','Confirmed','Rejected','Cancelled','Completed')),
        CONSTRAINT CK_CompletionArrival CHECK ([status] <> 'Completed' OR arrivedAt IS NOT NULL),
        -- Gửi yêu cầu chưa giải phóng sân. Chỉ duyệt hủy mới chuyển sang Cancelled.
        -- So sánh thời điểm chính xác, tránh đếm sai số giờ khi qua mốc giờ tròn.
        CONSTRAINT CK_Cancellation CHECK (
            (requestStatus IS NULL AND submittedAt IS NULL AND category IS NULL
             AND reason IS NULL AND [status] <> 'Cancelled')
            OR
            (requestStatus IS NOT NULL AND submittedAt IS NOT NULL AND category IS NOT NULL
             AND submittedAt < startDateTime
             AND ((requestStatus = 'Approved' AND [status] = 'Cancelled')
               OR (requestStatus = 'Awaiting Review' AND [status] IN ('Pending','Confirmed'))
               OR (requestStatus = 'Rejected' AND [status] <> 'Cancelled'))
             AND category = CASE WHEN submittedAt <= DATEADD(HOUR,-4,startDateTime)
                                 THEN 'Free' ELSE 'Late' END)
        )
    );

    -- Khoảng thời gian [bắt đầu, kết thúc). Hai lượt liền kề được phép.
    CREATE INDEX IX_BookingSchedule ON dbo.BOOKING (courtCode, startDateTime)
        INCLUDE (endDateTime, [status]);
    CREATE INDEX IX_BookingCustomer ON dbo.BOOKING (customerId, startDateTime DESC);

    -- Một đơn có 0 hoặc 1 payment. Chưa có dòng PAYMENT được hiểu là Unpaid.
    CREATE TABLE dbo.PAYMENT (
        paymentId  VARCHAR(20)   NOT NULL CONSTRAINT PK_Payment PRIMARY KEY,
        bookingId  VARCHAR(20)   NOT NULL CONSTRAINT UQ_PaymentBooking UNIQUE,
        amount     DECIMAL(12,2) NOT NULL,
        method     VARCHAR(30)   NOT NULL,
        [status]   VARCHAR(20)   NOT NULL,
        paidAt     DATETIME      NULL,
        recordedBy VARCHAR(20)   NOT NULL,
        CONSTRAINT FK_PaymentBooking FOREIGN KEY (bookingId) REFERENCES dbo.BOOKING(bookingId),
        CONSTRAINT FK_PaymentStaff FOREIGN KEY (recordedBy) REFERENCES dbo.USER_ACCOUNT(accountId),
        CONSTRAINT CK_PaymentAmount CHECK (amount > 0),
        CONSTRAINT CK_Method CHECK (method IN ('Cash','Bank Transfer')),
        CONSTRAINT CK_PaymentTime CHECK (
            ([status] = 'Paid' AND paidAt IS NOT NULL) OR
            ([status] = 'Unpaid' AND paidAt IS NULL)
        )
    );

    -- 3. Dữ liệu mẫu. Mật khẩu demo dùng bcrypt, cost 12, salt riêng.
    INSERT INTO dbo.USER_ACCOUNT (accountId,username,passwordHash,[name],email,phone,[role])
    VALUES
    ('U01','customer01','$2b$12$YnE3wHTGQRTRS/NuRGr26..uk5Lr3dJaJHsablkVo/t1lL4bxGAWy',N'Hoàng Anh','customer01@example.test','0900000001','Customer'),
    ('U02','staff01','$2b$12$wp/N6nvt8pB/zHiNQxmFK.zudYjk1Ttl7KF0GL7gAm51efcXIH6xu',N'Minh Nguyễn','staff01@example.test','0900000002','Reception Staff'),
    ('U03','manager01','$2b$12$aZ0l81YOzRJgh6N1xWQC4e2ttY.PCx0EHNy0wDVuhKZdMFge6BT8G',N'Thu Trần','manager01@example.test','0900000003','Manager');

    INSERT INTO dbo.COURT (courtCode,[name],openingTime,closingTime,[status]) VALUES
    ('C01',N'Court 01','06:00','22:00','Active'),
    ('C02',N'Court 02','06:00','22:00','Active'),
    ('C03',N'Court 03','06:00','22:00','Active'),
    ('C04',N'Court 04','06:00','22:00','Active'),
    ('C05',N'Court 05','06:00','22:00','Under Maintenance');

    INSERT INTO dbo.RENTAL_PRICE (ruleId,dayType,startTime,endTime,hourlyRate,effectiveDate) VALUES
    ('R01','Weekday','06:00','17:00',70000,'20260101'),
    ('R02','Weekday','17:00','22:00',100000,'20260101'),
    ('R03','Weekend','06:00','17:00',90000,'20260101'),
    ('R04','Weekend','17:00','22:00',120000,'20260101');

    DECLARE @nowVN DATETIME = DATEADD(HOUR,7,GETUTCDATE());
    DECLARE @today DATETIME = CAST(@nowVN AS DATE);
    DECLARE @nextDay DATETIME = DATEADD(DAY,1,@today);
    DECLARE @prevDay DATETIME = DATEADD(DAY,-1,@today);
    -- 1900-01-01 là thứ Hai. Cách tính này độc lập với SET DATEFIRST.
    DECLARE @peak INT = CASE WHEN DATEDIFF(DAY,'19000101',@nextDay)%7 >= 5 THEN 120000 ELSE 100000 END;
    DECLARE @offPeak INT = CASE WHEN DATEDIFF(DAY,'19000101',@prevDay)%7 >= 5 THEN 90000 ELSE 70000 END;

    INSERT INTO dbo.BOOKING
        (bookingId,customerId,courtCode,startDateTime,endDateTime,quotedPrice,[status],
         arrivedAt,requestStatus,submittedAt,category,reason)
    VALUES
    ('BK01','U01','C01',DATEADD(HOUR,18,@nextDay),DATEADD(HOUR,20,@nextDay),2*@peak,
     'Pending',NULL,NULL,NULL,NULL,NULL),
    ('BK02','U01','C02',DATEADD(HOUR,20,@nextDay),DATEADD(HOUR,21,@nextDay),@peak,
     'Confirmed',NULL,'Awaiting Review',@nowVN,'Free',NULL),
    ('BK03','U01','C03',DATEADD(HOUR,9,@prevDay),DATEADD(HOUR,10,@prevDay),@offPeak,
     'Completed',DATEADD(HOUR,9,@prevDay),NULL,NULL,NULL,NULL),
    ('BK04','U01','C04',DATEADD(HOUR,18,@nextDay),DATEADD(HOUR,19,@nextDay),@peak,
     'Cancelled',NULL,'Approved',@nowVN,'Free',NULL);

    INSERT INTO dbo.PAYMENT (paymentId,bookingId,amount,method,[status],paidAt,recordedBy)
    VALUES ('P01','BK03',@offPeak,'Cash','Paid',DATEADD(MINUTE,550,@prevDay),'U02');

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

-- 4. Truy vấn chỉ đọc. Có thể chạy lại toàn bộ phần này trong SSMS.
USE [RallyCourt_Preview];
GO
-- 4.1. Đơn, người đặt, trạng thái thanh toán và nhân viên thu tiền
SELECT b.bookingId, u.[name] AS customer, b.courtCode, b.startDateTime, b.endDateTime,
       b.quotedPrice, b.[status] AS bookingStatus, b.requestStatus,
       COALESCE(p.[status],'Unpaid') AS paymentStatus, s.username AS recordedBy
FROM dbo.BOOKING AS b
JOIN dbo.USER_ACCOUNT AS u ON u.accountId=b.customerId
LEFT JOIN dbo.PAYMENT AS p ON p.bookingId=b.bookingId
LEFT JOIN dbo.USER_ACCOUNT AS s ON s.accountId=p.recordedBy
ORDER BY b.bookingId;

-- 4.2. Dùng đúng khung giờ BK01 làm ví dụ. Dữ liệu ban đầu trả C02, C03, C04.
DECLARE @fromTime DATETIME, @toTime DATETIME;
SELECT @fromTime=startDateTime, @toTime=endDateTime FROM dbo.BOOKING WHERE bookingId='BK01';
SELECT c.courtCode,c.[name] FROM dbo.COURT AS c
WHERE c.[status]='Active'
  AND @fromTime < @toTime AND CAST(@fromTime AS DATE)=CAST(@toTime AS DATE)
  AND c.openingTime <= CAST(@fromTime AS TIME) AND c.closingTime >= CAST(@toTime AS TIME)
  AND NOT EXISTS (
      SELECT 1 FROM dbo.BOOKING AS b WHERE b.courtCode=c.courtCode
      AND b.[status] IN ('Pending','Confirmed')
      AND b.startDateTime < @toTime AND b.endDateTime > @fromTime
  )
ORDER BY c.courtCode;

-- 4.3. Doanh thu theo ngày thực thu. Đơn chưa thanh toán không đóng góp doanh thu.
SELECT CAST(p.paidAt AS DATE) AS receiptDate, SUM(p.amount) AS revenueVND
FROM dbo.PAYMENT AS p JOIN dbo.BOOKING AS b ON b.bookingId=p.bookingId
WHERE p.[status]='Paid' AND p.amount=b.quotedPrice
GROUP BY CAST(p.paidAt AS DATE) ORDER BY receiptDate;
GO
-- Phạm vi bản nháp
-- FK chỉ kiểm tra tài khoản tồn tại. Backend phải kiểm tra role và quyền sở hữu.
-- Khi ghi, cần khóa theo sân trong transaction rồi kiểm tra lại giờ mở cửa, trùng lịch
-- và giá trước khi INSERT. Truy vấn 4.2 chỉ hiển thị sân trống tại lúc đọc.
-- UNIQUE bảng giá chặn dòng trùng hệt, chưa ngăn hai khoảng giá giao nhau.
-- Backend kiểm tra quy tắc giá hiệu lực, trạng thái hợp lệ, điều kiện hủy và trả đủ.
-- Chỉ hoàn thành khi Confirmed, đã đến, đã hết giờ chơi và đã thanh toán đủ.
