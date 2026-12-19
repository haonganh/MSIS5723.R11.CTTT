-- RALLY COURT | Read-only SQL verification script (Section 5 & M6)
-- Safe to run repeatedly in SSMS or sqlcmd. Performs SELECT queries only.

USE [RallyCourt_Preview];
GO
SET NOCOUNT ON;

-- 1. Schema & table row count check
SELECT
    (SELECT COUNT(*) FROM sys.tables WHERE is_ms_shipped = 0) AS tableCount,
    (SELECT COUNT(*) FROM sys.columns c JOIN sys.tables t ON c.object_id = t.object_id WHERE t.is_ms_shipped = 0) AS columnCount,
    (SELECT COUNT(*) FROM sys.foreign_keys) AS foreignKeyCount,
    (SELECT COUNT(*) FROM dbo.USER_ACCOUNT) AS accountCount,
    (SELECT COUNT(*) FROM dbo.COURT) AS courtCount,
    (SELECT COUNT(*) FROM dbo.RENTAL_PRICE) AS priceRuleCount,
    (SELECT COUNT(*) FROM dbo.BOOKING) AS bookingCount,
    (SELECT COUNT(*) FROM dbo.PAYMENT) AS paymentCount;

-- 2. Bookings, customers, payment status, and staff recorder
SELECT b.bookingId, u.username AS customerUsername, u.[name] AS customerName,
       b.courtCode, b.startDateTime, b.endDateTime, b.quotedPrice,
       b.[status] AS bookingStatus, b.arrivedAt,
       b.requestStatus, b.submittedAt, b.category, b.reason,
       p.paymentId, COALESCE(p.[status], 'Unpaid') AS paymentStatus,
       p.method, p.amount AS paymentAmount, p.paidAt, s.username AS recordedBy
FROM dbo.BOOKING AS b
JOIN dbo.USER_ACCOUNT AS u ON u.accountId = b.customerId
LEFT JOIN dbo.PAYMENT AS p ON p.bookingId = b.bookingId
LEFT JOIN dbo.USER_ACCOUNT AS s ON s.accountId = p.recordedBy
ORDER BY b.startDateTime DESC, b.bookingId DESC;

-- 3. Daily verified revenue (matches RallyCourt_Preview.sql section 4.3)
SELECT CAST(p.paidAt AS DATE) AS receiptDate,
       COUNT(*) AS receiptCount,
       SUM(p.amount) AS revenueVND
FROM dbo.PAYMENT AS p
JOIN dbo.BOOKING AS b ON b.bookingId = p.bookingId
WHERE p.[status] = 'Paid'
  AND p.amount = b.quotedPrice
GROUP BY CAST(p.paidAt AS DATE)
ORDER BY receiptDate ASC;

-- 4. Total verified revenue
SELECT COALESCE(SUM(p.amount), 0) AS totalVerifiedRevenueVND,
       COUNT(*) AS totalVerifiedReceipts
FROM dbo.PAYMENT AS p
JOIN dbo.BOOKING AS b ON b.bookingId = p.bookingId
WHERE p.[status] = 'Paid'
  AND p.amount = b.quotedPrice;

-- 5. Schedule overlap detector (MUST return 0 rows)
SELECT b1.courtCode,
       b1.bookingId AS bookingA, b1.startDateTime AS startA, b1.endDateTime AS endA, b1.[status] AS statusA,
       b2.bookingId AS bookingB, b2.startDateTime AS startB, b2.endDateTime AS endB, b2.[status] AS statusB
FROM dbo.BOOKING AS b1
JOIN dbo.BOOKING AS b2
  ON b1.courtCode = b2.courtCode
 AND b1.bookingId < b2.bookingId
WHERE b1.[status] IN ('Pending', 'Confirmed')
  AND b2.[status] IN ('Pending', 'Confirmed')
  AND b1.startDateTime < b2.endDateTime
  AND b1.endDateTime > b2.startDateTime;

-- 6. Data integrity anomaly check (MUST return 0 rows)
SELECT 'COMPLETED_WITHOUT_PAID_PAYMENT' AS anomaly, b.bookingId
FROM dbo.BOOKING AS b
LEFT JOIN dbo.PAYMENT AS p ON p.bookingId = b.bookingId
WHERE b.[status] = 'Completed'
  AND (p.paymentId IS NULL OR p.[status] <> 'Paid' OR p.amount <> b.quotedPrice)
UNION ALL
SELECT 'PAYMENT_AMOUNT_MISMATCH' AS anomaly, b.bookingId
FROM dbo.BOOKING AS b
JOIN dbo.PAYMENT AS p ON p.bookingId = b.bookingId
WHERE p.amount <> b.quotedPrice
UNION ALL
SELECT 'CANCELLATION_CATEGORY_MISMATCH' AS anomaly, b.bookingId
FROM dbo.BOOKING AS b
WHERE b.submittedAt IS NOT NULL
  AND b.category <> CASE WHEN b.submittedAt <= DATEADD(HOUR, -4, b.startDateTime) THEN 'Free' ELSE 'Late' END;
GO
