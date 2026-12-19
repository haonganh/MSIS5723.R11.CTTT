import { createRequest, sql, type DbExecutor } from '../config/db.js';
import { fromSqlDateTimeVN, toSqlDateTimeVN } from '../lib/time.js';
import type {
  BookingRow,
  BookingStatus,
  CancellationCategory,
  CancellationRequestStatus,
  PaymentMethod,
  PaymentStatus,
} from '../types/domain.js';

export interface EnrichedBookingRow extends BookingRow {
  customerName: string;
  customerUsername: string;
  courtName: string;
  paymentId: string | null;
  paymentAmount: number | null;
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus;
  paymentPaidAt: Date | null;
  paymentRecordedBy: string | null;
  paymentRecordedByName: string | null;
}

function mapBooking(row: Record<string, unknown>): BookingRow {
  return {
    bookingId: String(row.bookingId),
    customerId: String(row.customerId),
    courtCode: String(row.courtCode),
    startDateTime: fromSqlDateTimeVN(row.startDateTime as Date),
    endDateTime: fromSqlDateTimeVN(row.endDateTime as Date),
    quotedPrice: Number(row.quotedPrice),
    status: row.status as BookingStatus,
    arrivedAt: row.arrivedAt ? fromSqlDateTimeVN(row.arrivedAt as Date) : null,
    requestStatus: (row.requestStatus as CancellationRequestStatus | null) ?? null,
    submittedAt: row.submittedAt ? fromSqlDateTimeVN(row.submittedAt as Date) : null,
    category: (row.category as CancellationCategory | null) ?? null,
    reason: (row.reason as string | null) ?? null,
  };
}

function mapEnrichedBooking(row: Record<string, unknown>): EnrichedBookingRow {
  return {
    ...mapBooking(row),
    customerName: String(row.customerName),
    customerUsername: String(row.customerUsername),
    courtName: String(row.courtName),
    paymentId: row.paymentId ? String(row.paymentId) : null,
    paymentAmount: row.paymentAmount !== null && row.paymentAmount !== undefined ? Number(row.paymentAmount) : null,
    paymentMethod: (row.paymentMethod as PaymentMethod | null) ?? null,
    paymentStatus: (row.paymentStatus as PaymentStatus | null) ?? 'Unpaid',
    paymentPaidAt: row.paymentPaidAt ? fromSqlDateTimeVN(row.paymentPaidAt as Date) : null,
    paymentRecordedBy: row.paymentRecordedBy ? String(row.paymentRecordedBy) : null,
    paymentRecordedByName: row.paymentRecordedByName ? String(row.paymentRecordedByName) : null,
  };
}

const ENRICHED_SELECT = `
  SELECT
    b.bookingId, b.customerId, b.courtCode, b.startDateTime, b.endDateTime,
    b.quotedPrice, b.[status], b.arrivedAt, b.requestStatus, b.submittedAt,
    b.category, b.reason,
    u.[name] AS customerName, u.username AS customerUsername,
    c.[name] AS courtName,
    p.paymentId, p.amount AS paymentAmount, p.method AS paymentMethod,
    COALESCE(p.[status], 'Unpaid') AS paymentStatus,
    p.paidAt AS paymentPaidAt, p.recordedBy AS paymentRecordedBy,
    s.[name] AS paymentRecordedByName
  FROM dbo.BOOKING AS b
  JOIN dbo.USER_ACCOUNT AS u ON u.accountId = b.customerId
  JOIN dbo.COURT AS c ON c.courtCode = b.courtCode
  LEFT JOIN dbo.PAYMENT AS p ON p.bookingId = b.bookingId
  LEFT JOIN dbo.USER_ACCOUNT AS s ON s.accountId = p.recordedBy
`;

export async function findActiveBookingsOnDateRange(
  executor: DbExecutor,
  rangeStart: Date,
  rangeEndExclusive: Date
): Promise<Array<{ courtCode: string; startDateTime: Date; endDateTime: Date }>> {
  const res = await createRequest(executor)
    .input('rangeStart', sql.DateTime, toSqlDateTimeVN(rangeStart))
    .input('rangeEnd', sql.DateTime, toSqlDateTimeVN(rangeEndExclusive))
    .query(`
      SELECT courtCode, startDateTime, endDateTime
      FROM dbo.BOOKING
      WHERE [status] IN ('Pending', 'Confirmed')
        AND startDateTime < @rangeEnd
        AND endDateTime > @rangeStart
    `);
  return res.recordset.map((r) => {
    const rec = r as Record<string, unknown>;
    return {
      courtCode: String(rec.courtCode),
      startDateTime: fromSqlDateTimeVN(rec.startDateTime as Date),
      endDateTime: fromSqlDateTimeVN(rec.endDateTime as Date),
    };
  });
}

export async function hasOverlappingBooking(
  executor: DbExecutor,
  courtCode: string,
  startInstant: Date,
  endInstant: Date
): Promise<boolean> {
  const res = await createRequest(executor)
    .input('courtCode', sql.VarChar(20), courtCode)
    .input('startDateTime', sql.DateTime, toSqlDateTimeVN(startInstant))
    .input('endDateTime', sql.DateTime, toSqlDateTimeVN(endInstant))
    .query(`
      SELECT TOP 1 bookingId
      FROM dbo.BOOKING
      WHERE courtCode = @courtCode
        AND [status] IN ('Pending', 'Confirmed')
        AND startDateTime < @endDateTime
        AND endDateTime > @startDateTime
    `);
  return res.recordset.length > 0;
}

export async function insertBooking(
  executor: DbExecutor,
  data: {
    bookingId: string;
    customerId: string;
    courtCode: string;
    startDateTime: Date;
    endDateTime: Date;
    quotedPrice: number;
  }
): Promise<void> {
  await createRequest(executor)
    .input('bookingId', sql.VarChar(20), data.bookingId)
    .input('customerId', sql.VarChar(20), data.customerId)
    .input('courtCode', sql.VarChar(20), data.courtCode)
    .input('startDateTime', sql.DateTime, toSqlDateTimeVN(data.startDateTime))
    .input('endDateTime', sql.DateTime, toSqlDateTimeVN(data.endDateTime))
    .input('quotedPrice', sql.Decimal(12, 2), data.quotedPrice)
    .query(`
      INSERT INTO dbo.BOOKING
        (bookingId, customerId, courtCode, startDateTime, endDateTime, quotedPrice, [status])
      VALUES
        (@bookingId, @customerId, @courtCode, @startDateTime, @endDateTime, @quotedPrice, 'Pending')
    `);
}

export async function findBookingById(
  executor: DbExecutor,
  bookingId: string,
  lock = false
): Promise<BookingRow | null> {
  const hint = lock ? 'WITH (UPDLOCK, HOLDLOCK)' : '';
  const res = await createRequest(executor)
    .input('bookingId', sql.VarChar(20), bookingId)
    .query(`
      SELECT bookingId, customerId, courtCode, startDateTime, endDateTime,
             quotedPrice, [status], arrivedAt, requestStatus, submittedAt, category, reason
      FROM dbo.BOOKING ${hint}
      WHERE bookingId = @bookingId
    `);
  const row = res.recordset[0] as Record<string, unknown> | undefined;
  return row ? mapBooking(row) : null;
}

export async function findEnrichedBookingById(
  executor: DbExecutor,
  bookingId: string
): Promise<EnrichedBookingRow | null> {
  const res = await createRequest(executor)
    .input('bookingId', sql.VarChar(20), bookingId)
    .query(`${ENRICHED_SELECT} WHERE b.bookingId = @bookingId`);
  const row = res.recordset[0] as Record<string, unknown> | undefined;
  return row ? mapEnrichedBooking(row) : null;
}

export async function listCustomerBookings(
  executor: DbExecutor,
  customerId: string
): Promise<EnrichedBookingRow[]> {
  const res = await createRequest(executor)
    .input('customerId', sql.VarChar(20), customerId)
    .query(`${ENRICHED_SELECT} WHERE b.customerId = @customerId ORDER BY b.startDateTime DESC, b.bookingId DESC`);
  return res.recordset.map((r) => mapEnrichedBooking(r as Record<string, unknown>));
}

export async function listStaffBookings(
  executor: DbExecutor,
  filters: {
    rangeStart?: Date;
    rangeEndExclusive?: Date;
    courtCode?: string;
    status?: BookingStatus;
    q?: string;
  }
): Promise<EnrichedBookingRow[]> {
  const req = createRequest(executor);
  const clauses: string[] = [];

  if (filters.rangeStart && filters.rangeEndExclusive) {
    req.input('rangeStart', sql.DateTime, toSqlDateTimeVN(filters.rangeStart));
    req.input('rangeEnd', sql.DateTime, toSqlDateTimeVN(filters.rangeEndExclusive));
    clauses.push('b.startDateTime >= @rangeStart AND b.startDateTime < @rangeEnd');
  }
  if (filters.courtCode) {
    req.input('courtCode', sql.VarChar(20), filters.courtCode);
    clauses.push('b.courtCode = @courtCode');
  }
  if (filters.status) {
    req.input('status', sql.VarChar(20), filters.status);
    clauses.push('b.[status] = @status');
  }
  if (filters.q) {
    const escapedQ = filters.q.replace(/([\\_%[])/g, '\\$1');
    req.input('q', sql.NVarChar(220), `%${escapedQ}%`);
    clauses.push(
      "(b.bookingId LIKE @q ESCAPE '\\' OR u.[name] LIKE @q ESCAPE '\\' OR u.username LIKE @q ESCAPE '\\')"
    );
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const res = await req.query(
    `${ENRICHED_SELECT} ${whereSql} ORDER BY b.startDateTime DESC, b.bookingId DESC`
  );
  return res.recordset.map((r) => mapEnrichedBooking(r as Record<string, unknown>));
}

export async function listPendingCancellations(executor: DbExecutor): Promise<EnrichedBookingRow[]> {
  const res = await createRequest(executor).query(`
    ${ENRICHED_SELECT}
    WHERE b.requestStatus = 'Awaiting Review'
    ORDER BY b.submittedAt ASC, b.startDateTime ASC
  `);
  return res.recordset.map((r) => mapEnrichedBooking(r as Record<string, unknown>));
}

export async function listUnresolvedBookingsForCourt(
  executor: DbExecutor,
  courtCode: string
): Promise<BookingRow[]> {
  const res = await createRequest(executor)
    .input('courtCode', sql.VarChar(20), courtCode)
    .query(`
      SELECT bookingId, customerId, courtCode, startDateTime, endDateTime,
             quotedPrice, [status], arrivedAt, requestStatus, submittedAt, category, reason
      FROM dbo.BOOKING
      WHERE courtCode = @courtCode
        AND [status] IN ('Pending', 'Confirmed')
      ORDER BY startDateTime ASC
    `);
  return res.recordset.map((r) => mapBooking(r as Record<string, unknown>));
}

export async function updateBookingStatus(
  executor: DbExecutor,
  bookingId: string,
  expectedCurrentStatus: BookingStatus,
  nextStatus: BookingStatus
): Promise<number> {
  const res = await createRequest(executor)
    .input('bookingId', sql.VarChar(20), bookingId)
    .input('expectedStatus', sql.VarChar(20), expectedCurrentStatus)
    .input('nextStatus', sql.VarChar(20), nextStatus)
    .query(`
      UPDATE dbo.BOOKING
      SET [status] = @nextStatus
      WHERE bookingId = @bookingId AND [status] = @expectedStatus
    `);
  return res.rowsAffected[0] ?? 0;
}

export async function recordBookingArrival(
  executor: DbExecutor,
  bookingId: string,
  arrivedAt: Date
): Promise<number> {
  const res = await createRequest(executor)
    .input('bookingId', sql.VarChar(20), bookingId)
    .input('arrivedAt', sql.DateTime, toSqlDateTimeVN(arrivedAt))
    .query(`
      UPDATE dbo.BOOKING
      SET arrivedAt = @arrivedAt
      WHERE bookingId = @bookingId
        AND [status] = 'Confirmed'
        AND arrivedAt IS NULL
    `);
  return res.rowsAffected[0] ?? 0;
}

export async function submitCancellationRequest(
  executor: DbExecutor,
  bookingId: string,
  submittedAt: Date,
  category: CancellationCategory
): Promise<number> {
  const res = await createRequest(executor)
    .input('bookingId', sql.VarChar(20), bookingId)
    .input('submittedAt', sql.DateTime, toSqlDateTimeVN(submittedAt))
    .input('category', sql.VarChar(20), category)
    .query(`
      UPDATE dbo.BOOKING
      SET requestStatus = 'Awaiting Review',
          submittedAt = @submittedAt,
          category = @category,
          reason = NULL
      WHERE bookingId = @bookingId
        AND [status] IN ('Pending', 'Confirmed')
        AND arrivedAt IS NULL
        AND (requestStatus IS NULL OR requestStatus <> 'Awaiting Review')
    `);
  return res.rowsAffected[0] ?? 0;
}

export async function approveCancellationRequest(
  executor: DbExecutor,
  bookingId: string
): Promise<number> {
  const res = await createRequest(executor)
    .input('bookingId', sql.VarChar(20), bookingId)
    .query(`
      UPDATE dbo.BOOKING
      SET requestStatus = 'Approved',
          [status] = 'Cancelled',
          reason = NULL
      WHERE bookingId = @bookingId
        AND requestStatus = 'Awaiting Review'
        AND [status] IN ('Pending', 'Confirmed')
    `);
  return res.rowsAffected[0] ?? 0;
}

export async function declineCancellationRequest(
  executor: DbExecutor,
  bookingId: string,
  reason: string
): Promise<number> {
  const res = await createRequest(executor)
    .input('bookingId', sql.VarChar(20), bookingId)
    .input('reason', sql.NVarChar(255), reason)
    .query(`
      UPDATE dbo.BOOKING
      SET requestStatus = 'Rejected',
          reason = @reason
      WHERE bookingId = @bookingId
        AND requestStatus = 'Awaiting Review'
    `);
  return res.rowsAffected[0] ?? 0;
}

export async function countBookingStatusInRange(
  executor: DbExecutor,
  rangeStart: Date,
  rangeEndExclusive: Date
): Promise<Array<{ status: BookingStatus; count: number }>> {
  const res = await createRequest(executor)
    .input('rangeStart', sql.DateTime, toSqlDateTimeVN(rangeStart))
    .input('rangeEnd', sql.DateTime, toSqlDateTimeVN(rangeEndExclusive))
    .query(`
      SELECT [status], COUNT(*) AS cnt
      FROM dbo.BOOKING
      WHERE startDateTime >= @rangeStart AND startDateTime < @rangeEnd
      GROUP BY [status]
    `);
  return res.recordset.map((r) => {
    const rec = r as Record<string, unknown>;
    return { status: rec.status as BookingStatus, count: Number(rec.cnt) };
  });
}
