import { createRequest, sql, type DbExecutor } from '../config/db.js';
import { formatSqlDate, fromSqlDateTimeVN, toSqlDateTimeVN } from '../lib/time.js';
import type { PaymentMethod, PaymentRow, PaymentStatus } from '../types/domain.js';

function mapPayment(row: Record<string, unknown>): PaymentRow {
  return {
    paymentId: String(row.paymentId),
    bookingId: String(row.bookingId),
    amount: Number(row.amount),
    method: row.method as PaymentMethod,
    status: row.status as PaymentStatus,
    paidAt: row.paidAt ? fromSqlDateTimeVN(row.paidAt as Date) : null,
    recordedBy: String(row.recordedBy),
  };
}

export async function findPaymentByBookingId(
  executor: DbExecutor,
  bookingId: string,
  lock = false
): Promise<PaymentRow | null> {
  const hint = lock ? 'WITH (UPDLOCK, HOLDLOCK)' : '';
  const res = await createRequest(executor)
    .input('bookingId', sql.VarChar(20), bookingId)
    .query(`
      SELECT paymentId, bookingId, amount, method, [status], paidAt, recordedBy
      FROM dbo.PAYMENT ${hint}
      WHERE bookingId = @bookingId
    `);
  const row = res.recordset[0] as Record<string, unknown> | undefined;
  return row ? mapPayment(row) : null;
}

export async function insertPayment(
  executor: DbExecutor,
  data: {
    paymentId: string;
    bookingId: string;
    amount: number;
    method: PaymentMethod;
    status: 'Paid';
    paidAt: Date;
    recordedBy: string;
  }
): Promise<PaymentRow> {
  await createRequest(executor)
    .input('paymentId', sql.VarChar(20), data.paymentId)
    .input('bookingId', sql.VarChar(20), data.bookingId)
    .input('amount', sql.Decimal(12, 2), data.amount)
    .input('method', sql.VarChar(30), data.method)
    .input('status', sql.VarChar(20), data.status)
    .input('paidAt', sql.DateTime, toSqlDateTimeVN(data.paidAt))
    .input('recordedBy', sql.VarChar(20), data.recordedBy)
    .query(`
      INSERT INTO dbo.PAYMENT
        (paymentId, bookingId, amount, method, [status], paidAt, recordedBy)
      VALUES
        (@paymentId, @bookingId, @amount, @method, @status, @paidAt, @recordedBy)
    `);
  return { ...data };
}

export async function markUnpaidPaymentAsPaid(
  executor: DbExecutor,
  paymentId: string,
  bookingId: string,
  paidAt: Date
): Promise<number> {
  const res = await createRequest(executor)
    .input('paymentId', sql.VarChar(20), paymentId)
    .input('bookingId', sql.VarChar(20), bookingId)
    .input('paidAt', sql.DateTime, toSqlDateTimeVN(paidAt))
    .query(`
      UPDATE dbo.PAYMENT
      SET [status] = 'Paid', paidAt = @paidAt
      WHERE paymentId = @paymentId
        AND bookingId = @bookingId
        AND [status] = 'Unpaid'
        AND paidAt IS NULL
    `);
  return res.rowsAffected[0] ?? 0;
}

export async function getDailyVerifiedRevenue(
  executor: DbExecutor,
  rangeStart: Date,
  rangeEndExclusive: Date
): Promise<Array<{ receiptDate: string; revenueVnd: number }>> {
  const res = await createRequest(executor)
    .input('rangeStart', sql.DateTime, toSqlDateTimeVN(rangeStart))
    .input('rangeEnd', sql.DateTime, toSqlDateTimeVN(rangeEndExclusive))
    .query(`
      SELECT CAST(p.paidAt AS DATE) AS receiptDate, SUM(p.amount) AS revenueVND
      FROM dbo.PAYMENT AS p
      JOIN dbo.BOOKING AS b ON b.bookingId = p.bookingId
      WHERE p.[status] = 'Paid'
        AND p.amount = b.quotedPrice
        AND p.paidAt >= @rangeStart
        AND p.paidAt < @rangeEnd
      GROUP BY CAST(p.paidAt AS DATE)
      ORDER BY receiptDate ASC
    `);
  return res.recordset.map((r) => {
    const rec = r as Record<string, unknown>;
    return {
      receiptDate: formatSqlDate(rec.receiptDate as Date | string),
      revenueVnd: Number(rec.revenueVND),
    };
  });
}

export interface RecentReceiptRow {
  paymentId: string;
  bookingId: string;
  courtCode: string;
  courtName: string;
  paidAt: Date;
  method: PaymentMethod;
  amount: number;
  recordedByName: string;
}

export async function listRecentVerifiedReceipts(
  executor: DbExecutor,
  rangeStart: Date,
  rangeEndExclusive: Date,
  limit = 10
): Promise<RecentReceiptRow[]> {
  const res = await createRequest(executor)
    .input('rangeStart', sql.DateTime, toSqlDateTimeVN(rangeStart))
    .input('rangeEnd', sql.DateTime, toSqlDateTimeVN(rangeEndExclusive))
    .input('limit', sql.Int, limit)
    .query(`
      SELECT TOP (@limit)
        p.paymentId, p.bookingId, b.courtCode, c.[name] AS courtName,
        p.paidAt, p.method, p.amount, s.[name] AS recordedByName
      FROM dbo.PAYMENT AS p
      JOIN dbo.BOOKING AS b ON b.bookingId = p.bookingId
      JOIN dbo.COURT AS c ON c.courtCode = b.courtCode
      JOIN dbo.USER_ACCOUNT AS s ON s.accountId = p.recordedBy
      WHERE p.[status] = 'Paid'
        AND p.amount = b.quotedPrice
        AND p.paidAt >= @rangeStart
        AND p.paidAt < @rangeEnd
      ORDER BY p.paidAt DESC, p.paymentId DESC
    `);
  return res.recordset.map((r) => {
    const rec = r as Record<string, unknown>;
    return {
      paymentId: String(rec.paymentId),
      bookingId: String(rec.bookingId),
      courtCode: String(rec.courtCode),
      courtName: String(rec.courtName),
      paidAt: fromSqlDateTimeVN(rec.paidAt as Date),
      method: rec.method as PaymentMethod,
      amount: Number(rec.amount),
      recordedByName: String(rec.recordedByName),
    };
  });
}
