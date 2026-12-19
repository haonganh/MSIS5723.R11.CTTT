-- RALLY COURT | Demo dataset supplement for local verification (M6 / Section 8)
-- Run ONLY on the local demo database RallyCourt_Preview AFTER RallyCourt_Preview.sql.
-- Idempotent: skips already-inserted demo IDs, never modifies or deletes user bookings,
-- and never alters BK01-BK04 or P01.

USE [RallyCourt_Preview];
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;

IF DB_NAME() <> N'RallyCourt_Preview'
    THROW 51010, N'Wrong database selected. Switch to RallyCourt_Preview before running.', 1;

IF OBJECT_ID(N'dbo.BOOKING', N'U') IS NULL OR OBJECT_ID(N'dbo.PAYMENT', N'U') IS NULL
    THROW 51011, N'Schema tables are missing. Run RallyCourt_Preview.sql first.', 1;

BEGIN TRY
    BEGIN TRANSACTION;

    DECLARE @rawNowVN DATETIME = DATEADD(HOUR, 7, GETUTCDATE());
    DECLARE @nowVN DATETIME = DATEADD(MILLISECOND, -DATEPART(MILLISECOND, @rawNowVN), @rawNowVN);
    DECLARE @today DATETIME = CAST(CAST(@nowVN AS DATE) AS DATETIME);
    DECLARE @prevDay DATETIME = DATEADD(DAY, -1, @today);
    DECLARE @nowHour INT = DATEPART(HOUR, @nowVN);
    DECLARE @isWeekendToday BIT = CASE WHEN DATEDIFF(DAY, '19000101', @today) % 7 >= 5 THEN 1 ELSE 0 END;
    DECLARE @isWeekendPrev BIT = CASE WHEN DATEDIFF(DAY, '19000101', @prevDay) % 7 >= 5 THEN 1 ELSE 0 END;

    -- Helper function via variables for standard 2026 rates
    -- Booking B: Confirmed, currently in progress (reached startDateTime, before endDateTime), arrivedAt NULL -> ready for Check in (UC08)
    IF @nowHour >= 6 AND @nowHour < 22
    BEGIN
        DECLARE @bStart DATETIME = DATEADD(HOUR, @nowHour, @today);
        DECLARE @bEnd DATETIME = DATEADD(HOUR, @nowHour + 1, @today);
        DECLARE @bPrice DECIMAL(12,2) =
            CASE
                WHEN @isWeekendToday = 1 AND @nowHour >= 17 THEN 120000
                WHEN @isWeekendToday = 1 THEN 90000
                WHEN @nowHour >= 17 THEN 100000
                ELSE 70000
            END;

        IF NOT EXISTS (SELECT 1 FROM dbo.BOOKING WHERE bookingId = 'BKDEMO_B')
           AND NOT EXISTS (
               SELECT 1 FROM dbo.BOOKING
               WHERE courtCode = 'C02' AND [status] IN ('Pending','Confirmed')
                 AND startDateTime < @bEnd AND endDateTime > @bStart
           )
        BEGIN
            INSERT INTO dbo.BOOKING
                (bookingId, customerId, courtCode, startDateTime, endDateTime, quotedPrice, [status],
                 arrivedAt, requestStatus, submittedAt, category, reason)
            VALUES
                ('BKDEMO_B', 'U01', 'C02', @bStart, @bEnd, @bPrice, 'Confirmed',
                 NULL, NULL, NULL, NULL, NULL);
        END
    END

    -- Booking C: Confirmed, arrivedAt set, session already ended, NO payment record -> ready for Record payment (UC24) & Complete (AD18)
    DECLARE @cStart DATETIME;
    DECLARE @cEnd DATETIME;
    DECLARE @cPrice DECIMAL(12,2);
    IF @nowHour >= 7 AND @nowHour <= 22
    BEGIN
        SET @cStart = DATEADD(HOUR, @nowHour - 1, @today);
        SET @cEnd = DATEADD(HOUR, @nowHour, @today);
        SET @cPrice =
            CASE
                WHEN @isWeekendToday = 1 AND (@nowHour - 1) >= 17 THEN 120000
                WHEN @isWeekendToday = 1 THEN 90000
                WHEN (@nowHour - 1) >= 17 THEN 100000
                ELSE 70000
            END;
    END
    ELSE
    BEGIN
        SET @cStart = DATEADD(HOUR, 20, @prevDay);
        SET @cEnd = DATEADD(HOUR, 21, @prevDay);
        SET @cPrice = CASE WHEN @isWeekendPrev = 1 THEN 120000 ELSE 100000 END;
    END

    IF NOT EXISTS (SELECT 1 FROM dbo.BOOKING WHERE bookingId = 'BKDEMO_C')
       AND NOT EXISTS (
           SELECT 1 FROM dbo.BOOKING
           WHERE courtCode = 'C03' AND [status] IN ('Pending','Confirmed')
             AND startDateTime < @cEnd AND endDateTime > @cStart
       )
    BEGIN
        INSERT INTO dbo.BOOKING
            (bookingId, customerId, courtCode, startDateTime, endDateTime, quotedPrice, [status],
             arrivedAt, requestStatus, submittedAt, category, reason)
        VALUES
            ('BKDEMO_C', 'U01', 'C03', @cStart, @cEnd, @cPrice, 'Confirmed',
             DATEADD(MINUTE, 2, @cStart), NULL, NULL, NULL, NULL);
    END

    -- Booking D + Unpaid Payment PDEMO_D: Confirmed, arrivedAt set, existing Unpaid Bank Transfer record -> ready for UC25 manual counter reconciliation
    DECLARE @dStart DATETIME;
    DECLARE @dEnd DATETIME;
    DECLARE @dPrice DECIMAL(12,2);
    IF @nowHour >= 7 AND @nowHour <= 22
    BEGIN
        SET @dStart = DATEADD(HOUR, @nowHour - 1, @today);
        SET @dEnd = DATEADD(HOUR, @nowHour, @today);
        SET @dPrice =
            CASE
                WHEN @isWeekendToday = 1 AND (@nowHour - 1) >= 17 THEN 120000
                WHEN @isWeekendToday = 1 THEN 90000
                WHEN (@nowHour - 1) >= 17 THEN 100000
                ELSE 70000
            END;
    END
    ELSE
    BEGIN
        SET @dStart = DATEADD(HOUR, 19, @prevDay);
        SET @dEnd = DATEADD(HOUR, 20, @prevDay);
        SET @dPrice = CASE WHEN @isWeekendPrev = 1 THEN 120000 ELSE 100000 END;
    END

    IF NOT EXISTS (SELECT 1 FROM dbo.BOOKING WHERE bookingId = 'BKDEMO_D')
       AND NOT EXISTS (
           SELECT 1 FROM dbo.BOOKING
           WHERE courtCode = 'C04' AND [status] IN ('Pending','Confirmed')
             AND startDateTime < @dEnd AND endDateTime > @dStart
       )
    BEGIN
        INSERT INTO dbo.BOOKING
            (bookingId, customerId, courtCode, startDateTime, endDateTime, quotedPrice, [status],
             arrivedAt, requestStatus, submittedAt, category, reason)
        VALUES
            ('BKDEMO_D', 'U01', 'C04', @dStart, @dEnd, @dPrice, 'Confirmed',
             DATEADD(MINUTE, 3, @dStart), NULL, NULL, NULL, NULL);

        IF NOT EXISTS (SELECT 1 FROM dbo.PAYMENT WHERE paymentId = 'PDEMO_D' OR bookingId = 'BKDEMO_D')
        BEGIN
            INSERT INTO dbo.PAYMENT
                (paymentId, bookingId, amount, method, [status], paidAt, recordedBy)
            VALUES
                ('PDEMO_D', 'BKDEMO_D', @dPrice, 'Bank Transfer', 'Unpaid', NULL, 'U02');
        END
    END

    -- Cancellation 4-hour boundary demo bookings (Free = exactly 4h00m before, Late = 3h59m before)
    -- submittedAt is strictly in the past (<= @nowVN) and startDateTime is in the future when run between 06:00 and 20:59.
    DECLARE @cancelHour INT = CASE WHEN @nowHour >= 6 AND @nowHour <= 18 THEN @nowHour + 3 WHEN @nowHour < 6 THEN 20 ELSE 21 END;
    DECLARE @cancelDate DATETIME = CASE WHEN @nowHour < 6 THEN @prevDay ELSE @today END;
    DECLARE @isWeekendCancel BIT = CASE WHEN DATEDIFF(DAY, '19000101', @cancelDate) % 7 >= 5 THEN 1 ELSE 0 END;
    DECLARE @cancelStart DATETIME = DATEADD(HOUR, @cancelHour, @cancelDate);
    DECLARE @cancelEnd DATETIME = DATEADD(HOUR, @cancelHour + 1, @cancelDate);
    DECLARE @cancelPrice DECIMAL(12,2) =
        CASE
            WHEN @isWeekendCancel = 1 AND @cancelHour >= 17 THEN 120000
            WHEN @isWeekendCancel = 1 THEN 90000
            WHEN @cancelHour >= 17 THEN 100000
            ELSE 70000
        END;
    DECLARE @freeSubmittedAt DATETIME = DATEADD(HOUR, -4, @cancelStart);
    DECLARE @lateSubmittedAt DATETIME = DATEADD(MINUTE, 1, @freeSubmittedAt); -- 3h59m before start

    IF @freeSubmittedAt <= @nowVN AND @lateSubmittedAt <= @nowVN
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM dbo.BOOKING WHERE bookingId = 'BKDEMO_FREE')
           AND NOT EXISTS (
               SELECT 1 FROM dbo.BOOKING
               WHERE courtCode = 'C01' AND [status] IN ('Pending','Confirmed')
                 AND startDateTime < @cancelEnd AND endDateTime > @cancelStart
           )
        BEGIN
            INSERT INTO dbo.BOOKING
                (bookingId, customerId, courtCode, startDateTime, endDateTime, quotedPrice, [status],
                 arrivedAt, requestStatus, submittedAt, category, reason)
            VALUES
                ('BKDEMO_FREE', 'U01', 'C01', @cancelStart, @cancelEnd, @cancelPrice, 'Confirmed',
                 NULL, 'Awaiting Review', @freeSubmittedAt, 'Free', NULL);
        END

        DECLARE @lateCourt VARCHAR(20) = CASE WHEN @nowHour = 22 THEN 'C02' ELSE 'C04' END;
        IF NOT EXISTS (SELECT 1 FROM dbo.BOOKING WHERE bookingId = 'BKDEMO_LATE')
           AND NOT EXISTS (
               SELECT 1 FROM dbo.BOOKING
               WHERE courtCode = @lateCourt AND [status] IN ('Pending','Confirmed')
                 AND startDateTime < @cancelEnd AND endDateTime > @cancelStart
           )
        BEGIN
            INSERT INTO dbo.BOOKING
                (bookingId, customerId, courtCode, startDateTime, endDateTime, quotedPrice, [status],
                 arrivedAt, requestStatus, submittedAt, category, reason)
            VALUES
                ('BKDEMO_LATE', 'U01', @lateCourt, @cancelStart, @cancelEnd, @cancelPrice, 'Confirmed',
                 NULL, 'Awaiting Review', @lateSubmittedAt, 'Late', NULL);
        END
    END

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
GO

-- Preview demo rows created
SELECT b.bookingId, b.courtCode, b.startDateTime, b.endDateTime, b.quotedPrice,
       b.[status], b.arrivedAt, b.requestStatus, b.submittedAt, b.category,
       p.paymentId, COALESCE(p.[status], 'Unpaid') AS paymentStatus, p.method
FROM dbo.BOOKING AS b
LEFT JOIN dbo.PAYMENT AS p ON p.bookingId = b.bookingId
WHERE b.bookingId LIKE 'BKDEMO_%'
ORDER BY b.bookingId;
GO
