import { getPool, withTransaction, type DbExecutor } from '../config/db.js';
import { AppError } from '../lib/AppError.js';
import { generateId } from '../lib/ids.js';
import {
  formatIsoVN,
  getDateStringVN,
  getDayRangeVN,
  getTimePartsVN,
  isWholeHourVN,
  nowVN,
  parseDateStringVN,
  parseIsoVN,
  parseTimeToMinutes,
} from '../lib/time.js';
import {
  findBookingById,
  findEnrichedBookingById,
  hasOverlappingBooking,
  insertBooking,
  listCustomerBookings,
  listPendingCancellations,
  listStaffBookings,
  recordBookingArrival,
  updateBookingStatus,
  type EnrichedBookingRow,
} from '../repositories/bookings.repository.js';
import { findCourtByCode } from '../repositories/courts.repository.js';
import { findPaymentByBookingId } from '../repositories/payments.repository.js';
import { listAllPriceRules } from '../repositories/prices.repository.js';
import { evaluateCancellationSubmission } from './cancellations.service.js';
import { calculateSlotBreakdown } from './pricing.service.js';
import type { BookingQuote, BookingStatus } from '../types/domain.js';

const VALID_BOOKING_STATUSES: BookingStatus[] = [
  'Pending',
  'Confirmed',
  'Completed',
  'Cancelled',
  'Rejected',
];

function validateAndParseSlotWindow(input: {
  courtCode?: unknown;
  startDateTime?: unknown;
  endDateTime?: unknown;
}): {
  courtCode: string;
  startInstant: Date;
  endInstant: Date;
  playDate: string;
  startHour: number;
  endHour: number;
} {
  const courtCode = typeof input.courtCode === 'string' ? input.courtCode.trim() : '';
  if (!courtCode) {
    throw new AppError(400, 'INVALID_COURT', 'Court code is required.');
  }
  if (typeof input.startDateTime !== 'string' || typeof input.endDateTime !== 'string') {
    throw new AppError(400, 'INVALID_DATETIME', 'Start and end timestamps are required.');
  }

  const startInstant = parseIsoVN(input.startDateTime);
  const endInstant = parseIsoVN(input.endDateTime);

  if (startInstant.getTime() >= endInstant.getTime()) {
    throw new AppError(400, 'INVALID_TIME_RANGE', 'End time must be after start time.');
  }

  const startDate = getDateStringVN(startInstant);
  const endDate = getDateStringVN(endInstant);
  const endParts = getTimePartsVN(endInstant);
  const startParts = getTimePartsVN(startInstant);

  if (startDate !== endDate) {
    throw new AppError(
      400,
      'SAME_DAY_REQUIRED',
      'All hours in a single booking must be on the same calendar day.'
    );
  }

  if (!isWholeHourVN(startInstant) || !isWholeHourVN(endInstant)) {
    throw new AppError(
      400,
      'WHOLE_HOUR_REQUIRED',
      'Bookings must start and end on whole-hour boundaries.'
    );
  }

  return {
    courtCode,
    startInstant,
    endInstant,
    playDate: startDate,
    startHour: startParts.hour,
    endHour: endParts.hour,
  };
}

async function buildQuoteWithExecutor(
  executor: DbExecutor,
  parsed: ReturnType<typeof validateAndParseSlotWindow>,
  lockCourt: boolean
): Promise<BookingQuote> {
  const court = await findCourtByCode(executor, parsed.courtCode, lockCourt);
  if (!court) {
    throw new AppError(404, 'COURT_NOT_FOUND', 'Selected court was not found.');
  }
  if (court.status !== 'Active') {
    throw new AppError(409, 'COURT_UNAVAILABLE', `${court.name} is currently under maintenance.`);
  }

  const now = nowVN();
  if (parsed.startInstant.getTime() <= now.getTime()) {
    throw new AppError(
      409,
      'PAST_SLOT',
      'Selected time slot is no longer in the future. Please choose an upcoming hour.'
    );
  }

  const openMin = parseTimeToMinutes(court.openingTime);
  const closeMin = parseTimeToMinutes(court.closingTime);
  if (parsed.startHour * 60 < openMin || parsed.endHour * 60 > closeMin) {
    throw new AppError(
      400,
      'OUTSIDE_OPENING_HOURS',
      `${court.name} operates from ${court.openingTime} to ${court.closingTime}.`
    );
  }

  const overlaps = await hasOverlappingBooking(
    executor,
    court.courtCode,
    parsed.startInstant,
    parsed.endInstant
  );
  if (overlaps) {
    throw new AppError(
      409,
      'SLOT_UNAVAILABLE',
      'One or more selected hours are no longer available. Please pick another time.'
    );
  }

  const rules = await listAllPriceRules(executor);
  const { items, quotedPrice } = calculateSlotBreakdown(
    rules,
    parsed.playDate,
    parsed.startHour,
    parsed.endHour
  );

  return {
    courtCode: court.courtCode,
    courtName: court.name,
    date: parsed.playDate,
    startDateTime: formatIsoVN(parsed.startInstant),
    endDateTime: formatIsoVN(parsed.endInstant),
    durationHours: parsed.endHour - parsed.startHour,
    items,
    quotedPrice,
    currency: 'VND',
  };
}

export async function quoteBooking(input: {
  courtCode?: unknown;
  startDateTime?: unknown;
  endDateTime?: unknown;
}): Promise<BookingQuote> {
  const parsed = validateAndParseSlotWindow(input);
  return buildQuoteWithExecutor(getPool(), parsed, false);
}

export async function createCustomerBooking(
  customerId: string,
  input: {
    courtCode?: unknown;
    startDateTime?: unknown;
    endDateTime?: unknown;
    expectedPrice?: unknown;
  }
) {
  const parsed = validateAndParseSlotWindow(input);
  const expectedPrice =
    typeof input.expectedPrice === 'number'
      ? input.expectedPrice
      : typeof input.expectedPrice === 'string' && input.expectedPrice.trim() !== ''
        ? Number(input.expectedPrice)
        : Number.NaN;

  if (!Number.isFinite(expectedPrice) || expectedPrice <= 0) {
    throw new AppError(400, 'INVALID_EXPECTED_PRICE', 'Expected quoted price is required.');
  }

  return withTransaction(async (tx) => {
    // Locks COURT row with UPDLOCK, HOLDLOCK and re-checks availability & pricing inside transaction
    const quote = await buildQuoteWithExecutor(tx, parsed, true);

    if (Math.abs(quote.quotedPrice - expectedPrice) > 0.001) {
      throw new AppError(
        409,
        'PRICE_CHANGED',
        'Rental prices changed since your quote was generated. Please review the updated total before confirming.',
        { details: { newQuote: quote } }
      );
    }

    const bookingId = generateId('BK');
    await insertBooking(tx, {
      bookingId,
      customerId,
      courtCode: quote.courtCode,
      startDateTime: parsed.startInstant,
      endDateTime: parsed.endInstant,
      quotedPrice: quote.quotedPrice,
    });

    return {
      bookingId,
      courtCode: quote.courtCode,
      courtName: quote.courtName,
      startDateTime: quote.startDateTime,
      endDateTime: quote.endDateTime,
      quotedPrice: quote.quotedPrice,
      status: 'Pending' as const,
      currency: 'VND' as const,
    };
  });
}

function serializeCustomerBooking(row: EnrichedBookingRow, nowInstant: Date) {
  const cancelEval = evaluateCancellationSubmission(row, nowInstant);
  return {
    bookingId: row.bookingId,
    courtCode: row.courtCode,
    courtName: row.courtName,
    startDateTime: formatIsoVN(row.startDateTime),
    endDateTime: formatIsoVN(row.endDateTime),
    quotedPrice: row.quotedPrice,
    status: row.status,
    arrivedAt: row.arrivedAt ? formatIsoVN(row.arrivedAt) : null,
    paymentStatus: row.paymentStatus,
    paymentMethod: row.paymentMethod,
    paymentPaidAt: row.paymentPaidAt ? formatIsoVN(row.paymentPaidAt) : null,
    requestStatus: row.requestStatus,
    submittedAt: row.submittedAt ? formatIsoVN(row.submittedAt) : null,
    category: row.category,
    reason: row.reason,
    canRequestCancellation: cancelEval.eligible,
    cancellationBlockReason: cancelEval.blockReason,
  };
}

export async function getCustomerBookings(customerId: string) {
  const rows = await listCustomerBookings(getPool(), customerId);
  const now = nowVN();
  return rows.map((row) => serializeCustomerBooking(row, now));
}

export async function getCustomerBookingDetails(customerId: string, bookingId: string) {
  const row = await findEnrichedBookingById(getPool(), bookingId);
  if (!row || row.customerId !== customerId) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
  }
  return serializeCustomerBooking(row, nowVN());
}

export function serializeStaffBooking(row: EnrichedBookingRow, nowInstant: Date) {
  const hasOpenCancellation = row.requestStatus === 'Awaiting Review';
  const isConfirmed = row.status === 'Confirmed';
  const isPending = row.status === 'Pending';
  const hasArrived = row.arrivedAt !== null;
  const hasStarted = nowInstant.getTime() >= row.startDateTime.getTime();
  const hasEnded = nowInstant.getTime() >= row.endDateTime.getTime();
  const isPaidFull =
    row.paymentId !== null &&
    row.paymentStatus === 'Paid' &&
    row.paymentAmount !== null &&
    Math.abs(row.paymentAmount - row.quotedPrice) < 0.001;
  const hasUnpaidRecord =
    row.paymentId !== null &&
    row.paymentStatus === 'Unpaid' &&
    row.paymentAmount !== null &&
    Math.abs(row.paymentAmount - row.quotedPrice) < 0.001;

  const canConfirm = isPending && !hasOpenCancellation;
  const canReject = isPending && !hasOpenCancellation;
  const canReviewCancellation = hasOpenCancellation;
  const canCheckIn = isConfirmed && !hasArrived && !hasOpenCancellation && hasStarted && !hasEnded;
  const canRecordPayment = isConfirmed && hasArrived && !hasOpenCancellation && row.paymentId === null;
  const canUpdatePaymentStatus = isConfirmed && hasArrived && !hasOpenCancellation && hasUnpaidRecord;
  const canComplete = isConfirmed && hasArrived && !hasOpenCancellation && hasEnded && isPaidFull;

  let statusHint: string | null = null;
  if (isConfirmed && !hasOpenCancellation && !hasArrived && !hasStarted) {
    statusHint = 'Not yet due';
  } else if (isConfirmed && !hasOpenCancellation && !hasArrived && hasEnded) {
    statusHint = 'Session ended';
  } else if (isConfirmed && !hasOpenCancellation && hasArrived && isPaidFull && !hasEnded) {
    statusHint = 'In play';
  } else if (isConfirmed && !hasOpenCancellation && hasArrived && hasUnpaidRecord) {
    statusHint = 'Reconcile payment';
  }

  return {
    bookingId: row.bookingId,
    customerId: row.customerId,
    customerName: row.customerName,
    customerUsername: row.customerUsername,
    courtCode: row.courtCode,
    courtName: row.courtName,
    startDateTime: formatIsoVN(row.startDateTime),
    endDateTime: formatIsoVN(row.endDateTime),
    quotedPrice: row.quotedPrice,
    status: row.status,
    arrivedAt: row.arrivedAt ? formatIsoVN(row.arrivedAt) : null,
    requestStatus: row.requestStatus,
    submittedAt: row.submittedAt ? formatIsoVN(row.submittedAt) : null,
    category: row.category,
    reason: row.reason,
    paymentId: row.paymentId,
    paymentAmount: row.paymentAmount,
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus,
    paymentPaidAt: row.paymentPaidAt ? formatIsoVN(row.paymentPaidAt) : null,
    paymentRecordedBy: row.paymentRecordedBy,
    paymentRecordedByName: row.paymentRecordedByName,
    canConfirm,
    canReject,
    canReviewCancellation,
    canCheckIn,
    canRecordPayment,
    canUpdatePaymentStatus,
    canComplete,
    statusHint,
  };
}

export async function getStaffOverview() {
  const pool = getPool();
  const now = nowVN();
  const todayDate = getDateStringVN(now);
  const { startInstant, endExclusiveInstant } = getDayRangeVN(todayDate);

  const [todayBookings, allPending, awaitingCancellations] = await Promise.all([
    listStaffBookings(pool, { rangeStart: startInstant, rangeEndExclusive: endExclusiveInstant }),
    listStaffBookings(pool, { status: 'Pending' }),
    listPendingCancellations(pool),
  ]);

  const checkedInToday = todayBookings.filter(
    (b) => b.status === 'Confirmed' && b.arrivedAt !== null
  ).length;

  // Build reception queue: today's non-cancelled/non-rejected bookings + any pending or awaiting-review bookings for other dates
  const seen = new Set<string>();
  const queueRows: EnrichedBookingRow[] = [];
  for (const row of todayBookings) {
    if (row.status === 'Pending' || row.status === 'Confirmed') {
      seen.add(row.bookingId);
      queueRows.push(row);
    }
  }
  for (const row of awaitingCancellations) {
    if (!seen.has(row.bookingId)) {
      seen.add(row.bookingId);
      queueRows.push(row);
    }
  }
  for (const row of allPending) {
    if (!seen.has(row.bookingId)) {
      seen.add(row.bookingId);
      queueRows.push(row);
    }
  }

  queueRows.sort((a, b) => a.startDateTime.getTime() - b.startDateTime.getTime());

  return {
    todayDate,
    serverNow: formatIsoVN(now),
    stats: {
      bookingsToday: todayBookings.length,
      pendingCount: allPending.length,
      checkedInCount: checkedInToday,
      awaitingReviewCount: awaitingCancellations.length,
    },
    receptionQueue: queueRows.map((r) => serializeStaffBooking(r, now)),
  };
}

export async function getStaffBookingsList(query: {
  date?: unknown;
  courtCode?: unknown;
  status?: unknown;
  q?: unknown;
}) {
  let rangeStart: Date | undefined;
  let rangeEndExclusive: Date | undefined;

  if (typeof query.date === 'string' && query.date.trim() !== '') {
    const d = query.date.trim();
    parseDateStringVN(d);
    const range = getDayRangeVN(d);
    rangeStart = range.startInstant;
    rangeEndExclusive = range.endExclusiveInstant;
  }

  let courtCode: string | undefined;
  if (typeof query.courtCode === 'string' && query.courtCode.trim() !== '' && query.courtCode.trim() !== 'ALL') {
    courtCode = query.courtCode.trim();
    if (courtCode.length > 20 || !/^[A-Za-z0-9_-]+$/.test(courtCode)) {
      throw new AppError(400, 'INVALID_FILTER', 'Invalid court code filter.');
    }
  }

  let status: BookingStatus | undefined;
  if (typeof query.status === 'string' && query.status.trim() !== '' && query.status.trim() !== 'All') {
    const s = query.status.trim();
    if (!VALID_BOOKING_STATUSES.includes(s as BookingStatus)) {
      throw new AppError(400, 'INVALID_FILTER', 'Invalid booking status filter.');
    }
    status = s as BookingStatus;
  }

  let q: string | undefined;
  if (typeof query.q === 'string' && query.q.trim() !== '') {
    q = query.q.trim();
    if (q.length > 100) {
      throw new AppError(400, 'INVALID_FILTER', 'Search query is too long.');
    }
  }

  const rows = await listStaffBookings(getPool(), {
    rangeStart,
    rangeEndExclusive,
    courtCode,
    status,
    q,
  });
  const now = nowVN();
  return rows.map((r) => serializeStaffBooking(r, now));
}

export async function getStaffBookingById(bookingId: string) {
  const row = await findEnrichedBookingById(getPool(), bookingId);
  if (!row) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
  }
  return serializeStaffBooking(row, nowVN());
}

export async function confirmBooking(bookingId: string) {
  return withTransaction(async (tx) => {
    const initial = await findBookingById(tx, bookingId);
    if (!initial) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }
    await findCourtByCode(tx, initial.courtCode, true);
    const locked = await findBookingById(tx, bookingId, true);
    if (!locked) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    if (locked.requestStatus === 'Awaiting Review') {
      throw new AppError(
        409,
        'OPEN_CANCELLATION',
        'Resolve the open cancellation request before confirming this booking.'
      );
    }
    if (locked.status !== 'Pending') {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Only Pending bookings can be confirmed (current status: ${locked.status}).`
      );
    }

    const rows = await updateBookingStatus(tx, bookingId, 'Pending', 'Confirmed');
    if (rows !== 1) {
      throw new AppError(409, 'UPDATE_CONFLICT', 'Booking status changed concurrently.');
    }

    return { bookingId, status: 'Confirmed' as const };
  });
}

export async function rejectBooking(bookingId: string) {
  return withTransaction(async (tx) => {
    const initial = await findBookingById(tx, bookingId);
    if (!initial) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }
    await findCourtByCode(tx, initial.courtCode, true);
    const locked = await findBookingById(tx, bookingId, true);
    if (!locked) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    if (locked.requestStatus === 'Awaiting Review') {
      throw new AppError(
        409,
        'OPEN_CANCELLATION',
        'Resolve the open cancellation request before rejecting this booking.'
      );
    }
    if (locked.status !== 'Pending') {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Only Pending bookings can be rejected (current status: ${locked.status}).`
      );
    }

    const rows = await updateBookingStatus(tx, bookingId, 'Pending', 'Rejected');
    if (rows !== 1) {
      throw new AppError(409, 'UPDATE_CONFLICT', 'Booking status changed concurrently.');
    }

    return { bookingId, status: 'Rejected' as const };
  });
}

export async function recordCustomerArrival(bookingId: string) {
  return withTransaction(async (tx) => {
    const initial = await findBookingById(tx, bookingId);
    if (!initial) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }
    await findCourtByCode(tx, initial.courtCode, true);
    const locked = await findBookingById(tx, bookingId, true);
    if (!locked) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    if (locked.requestStatus === 'Awaiting Review') {
      throw new AppError(
        409,
        'OPEN_CANCELLATION',
        'Resolve the open cancellation request before recording customer arrival.'
      );
    }
    if (locked.status !== 'Confirmed') {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Customer arrival can only be recorded for Confirmed bookings (current status: ${locked.status}).`
      );
    }
    if (locked.arrivedAt !== null) {
      throw new AppError(409, 'ALREADY_CHECKED_IN', 'Customer arrival has already been recorded.');
    }

    const now = nowVN();
    if (now.getTime() < locked.startDateTime.getTime()) {
      throw new AppError(
        409,
        'CHECK_IN_TOO_EARLY',
        'Check-in is only available once the booking start time has been reached.'
      );
    }
    if (now.getTime() >= locked.endDateTime.getTime()) {
      throw new AppError(
        409,
        'SESSION_ENDED',
        'Check-in cannot be recorded after the booking session has ended.'
      );
    }

    const rows = await recordBookingArrival(tx, bookingId, now);
    if (rows !== 1) {
      throw new AppError(409, 'ALREADY_CHECKED_IN', 'Arrival was already recorded.');
    }

    return {
      bookingId,
      status: 'Confirmed' as const,
      arrivedAt: formatIsoVN(now),
    };
  });
}

export async function completeBooking(bookingId: string) {
  return withTransaction(async (tx) => {
    const initial = await findBookingById(tx, bookingId);
    if (!initial) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    // Lock order: COURT -> BOOKING -> PAYMENT
    await findCourtByCode(tx, initial.courtCode, true);
    const locked = await findBookingById(tx, bookingId, true);
    if (!locked) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    if (locked.requestStatus === 'Awaiting Review') {
      throw new AppError(
        409,
        'OPEN_CANCELLATION',
        'Resolve the open cancellation request before completing this booking.'
      );
    }
    if (locked.status !== 'Confirmed') {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Only Confirmed bookings can be completed (current status: ${locked.status}).`
      );
    }
    if (locked.arrivedAt === null) {
      throw new AppError(
        409,
        'ARRIVAL_REQUIRED',
        'Customer check-in must be recorded before completing the booking.'
      );
    }

    const now = nowVN();
    if (now.getTime() < locked.endDateTime.getTime()) {
      throw new AppError(
        409,
        'SESSION_NOT_ENDED',
        'A booking can only be completed after the playing session has ended.'
      );
    }

    const payment = await findPaymentByBookingId(tx, bookingId, true);
    if (!payment || payment.status !== 'Paid' || Math.abs(payment.amount - locked.quotedPrice) > 0.001) {
      throw new AppError(
        409,
        'PAYMENT_REQUIRED',
        'Full verified payment must be recorded before completing this booking.'
      );
    }

    const rows = await updateBookingStatus(tx, bookingId, 'Confirmed', 'Completed');
    if (rows !== 1) {
      throw new AppError(409, 'UPDATE_CONFLICT', 'Booking could not be marked as Completed.');
    }

    return {
      bookingId,
      status: 'Completed' as const,
    };
  });
}
