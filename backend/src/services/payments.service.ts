import { getPool, withTransaction } from '../config/db.js';
import { AppError } from '../lib/AppError.js';
import { generateId } from '../lib/ids.js';
import { formatIsoVN, nowVN, parseIsoVN } from '../lib/time.js';
import {
  findBookingById,
  findEnrichedBookingById,
} from '../repositories/bookings.repository.js';
import { findCourtByCode } from '../repositories/courts.repository.js';
import {
  findPaymentByBookingId,
  insertPayment,
  markUnpaidPaymentAsPaid,
} from '../repositories/payments.repository.js';
import type { PaymentMethod } from '../types/domain.js';

const VALID_METHODS: PaymentMethod[] = ['Cash', 'Bank Transfer'];

export async function getBookingPaymentDetails(bookingId: string) {
  const row = await findEnrichedBookingById(getPool(), bookingId);
  if (!row) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
  }

  const hasOpenCancellation = row.requestStatus === 'Awaiting Review';
  const eligibleBase =
    row.status === 'Confirmed' && row.arrivedAt !== null && !hasOpenCancellation;

  const canRecordPayment = eligibleBase && row.paymentId === null;
  const hasFullUnpaidRecord =
    row.paymentId !== null &&
    row.paymentStatus === 'Unpaid' &&
    row.paymentAmount !== null &&
    Math.abs(row.paymentAmount - row.quotedPrice) < 0.001;
  const canUpdatePaymentStatus = eligibleBase && hasFullUnpaidRecord;

  let eligibilityNote: string | null = null;
  if (row.paymentStatus === 'Paid') {
    eligibilityNote = 'Full payment has been recorded and verified.';
  } else if (hasOpenCancellation) {
    eligibilityNote = 'Resolve the open cancellation request before handling payment.';
  } else if (row.status !== 'Confirmed') {
    eligibilityNote = `Payment cannot be collected while booking status is ${row.status}.`;
  } else if (row.arrivedAt === null) {
    eligibilityNote = 'Record customer check-in before collecting or verifying payment.';
  } else if (row.paymentId !== null && row.paymentStatus === 'Unpaid') {
    eligibilityNote =
      'An Unpaid payment record already exists. Verify the original receipt at the counter and update payment status instead of collecting again.';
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
    bookingStatus: row.status,
    arrivedAt: row.arrivedAt ? formatIsoVN(row.arrivedAt) : null,
    amountDue: row.quotedPrice,
    paymentStatus: row.paymentStatus,
    payment: row.paymentId
      ? {
          paymentId: row.paymentId,
          bookingId: row.bookingId,
          amount: row.paymentAmount!,
          method: row.paymentMethod!,
          status: row.paymentStatus,
          paidAt: row.paymentPaidAt ? formatIsoVN(row.paymentPaidAt) : null,
          recordedBy: row.paymentRecordedBy!,
          recordedByName: row.paymentRecordedByName ?? row.paymentRecordedBy!,
        }
      : null,
    canRecordPayment,
    canUpdatePaymentStatus,
    eligibilityNote,
  };
}

export async function recordNewPayment(
  bookingId: string,
  staffAccountId: string,
  input: { method?: unknown; amount?: unknown }
) {
  const fieldErrors: Record<string, string> = {};

  const method = input.method;
  if (typeof method !== 'string' || !VALID_METHODS.includes(method as PaymentMethod)) {
    fieldErrors.method = 'Payment method must be Cash or Bank Transfer.';
  }

  const amount =
    typeof input.amount === 'number'
      ? input.amount
      : typeof input.amount === 'string' && input.amount.trim() !== ''
        ? Number(input.amount)
        : Number.NaN;

  if (!Number.isFinite(amount) || amount <= 0) {
    fieldErrors.amount = 'Enter the exact amount received in VND.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please fix the highlighted fields.', {
      fieldErrors,
    });
  }

  return withTransaction(async (tx) => {
    const initial = await findBookingById(tx, bookingId);
    if (!initial) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    // Consistent lock order: COURT -> BOOKING -> PAYMENT
    await findCourtByCode(tx, initial.courtCode, true);
    const locked = await findBookingById(tx, bookingId, true);
    if (!locked) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    if (locked.requestStatus === 'Awaiting Review') {
      throw new AppError(
        409,
        'OPEN_CANCELLATION',
        'Resolve the open cancellation request before recording payment.'
      );
    }
    if (locked.status !== 'Confirmed') {
      throw new AppError(
        409,
        'BOOKING_NOT_CONFIRMED',
        `Payment can only be recorded for Confirmed bookings (current status: ${locked.status}).`
      );
    }
    if (locked.arrivedAt === null) {
      throw new AppError(
        409,
        'ARRIVAL_REQUIRED',
        'Record customer arrival before collecting payment.'
      );
    }

    const existingPayment = await findPaymentByBookingId(tx, bookingId, true);
    if (existingPayment) {
      throw new AppError(
        409,
        'PAYMENT_ALREADY_EXISTS',
        existingPayment.status === 'Paid'
          ? 'Payment has already been recorded for this booking.'
          : 'An Unpaid payment record already exists for this booking. Reconcile it from Payment details instead of collecting again.'
      );
    }

    if (Math.abs(amount - locked.quotedPrice) > 0.001) {
      throw new AppError(
        400,
        'AMOUNT_MISMATCH',
        `Amount received must equal the exact amount due (${Math.round(locked.quotedPrice).toLocaleString('en-US')} ₫).`,
        {
          fieldErrors: {
            amount: `Enter the exact amount due (${Math.round(locked.quotedPrice).toLocaleString('en-US')} ₫).`,
          },
        }
      );
    }

    const paidAt = nowVN();
    const paymentId = generateId('P');
    const created = await insertPayment(tx, {
      paymentId,
      bookingId: locked.bookingId,
      amount: locked.quotedPrice,
      method: method as PaymentMethod,
      status: 'Paid',
      paidAt,
      recordedBy: staffAccountId,
    });

    return {
      paymentId: created.paymentId,
      bookingId: created.bookingId,
      amount: created.amount,
      method: created.method,
      status: created.status,
      paidAt: formatIsoVN(paidAt),
      recordedBy: created.recordedBy,
      bookingStatus: locked.status,
    };
  });
}

/**
 * UC25: Manual counter reconciliation on an existing Unpaid payment record.
 * Never inserts a second PAYMENT row, never reverses Paid -> Unpaid,
 * and preserves the original recordedBy account.
 */
export async function updateExistingPaymentStatus(
  bookingId: string,
  input: {
    paymentId?: unknown;
    amount?: unknown;
    method?: unknown;
    paidAt?: unknown;
    status?: unknown;
  }
) {
  const fieldErrors: Record<string, string> = {};

  if (input.status !== 'Paid') {
    fieldErrors.status = 'Only Unpaid to Paid reconciliation is allowed.';
  }

  const paymentId = typeof input.paymentId === 'string' ? input.paymentId.trim() : '';
  if (!paymentId) {
    fieldErrors.paymentId = 'Enter the existing payment ID from the counter receipt.';
  }

  const method = input.method;
  if (typeof method !== 'string' || !VALID_METHODS.includes(method as PaymentMethod)) {
    fieldErrors.method = 'Select the verified payment method (Cash or Bank Transfer).';
  }

  const amount =
    typeof input.amount === 'number'
      ? input.amount
      : typeof input.amount === 'string' && input.amount.trim() !== ''
        ? Number(input.amount)
        : Number.NaN;
  if (!Number.isFinite(amount) || amount <= 0) {
    fieldErrors.amount = 'Enter the verified receipt amount in VND.';
  }

  const rawPaidAt = typeof input.paidAt === 'string' ? input.paidAt.trim() : '';
  let verifiedPaidAt: Date | null = null;
  if (!rawPaidAt) {
    fieldErrors.paidAt = 'Enter the verified payment timestamp from the counter receipt.';
  } else {
    try {
      verifiedPaidAt = parseIsoVN(rawPaidAt);
    } catch {
      fieldErrors.paidAt = 'Verified payment time must be a valid timestamp (+07:00).';
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Provide complete counter receipt details to verify payment. Leave the payment Unpaid if evidence is missing.',
      { fieldErrors }
    );
  }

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
        'Resolve the open cancellation request before updating payment status.'
      );
    }
    if (locked.status !== 'Confirmed') {
      throw new AppError(
        409,
        'BOOKING_NOT_CONFIRMED',
        `Payment status can only be updated for Confirmed bookings (current status: ${locked.status}).`
      );
    }
    if (locked.arrivedAt === null) {
      throw new AppError(
        409,
        'ARRIVAL_REQUIRED',
        'Customer check-in must be recorded before updating payment status.'
      );
    }

    const existing = await findPaymentByBookingId(tx, bookingId, true);
    if (!existing) {
      throw new AppError(
        409,
        'PAYMENT_NOT_FOUND',
        'No existing payment record found for this booking. Use Record payment instead.'
      );
    }
    if (existing.status === 'Paid') {
      throw new AppError(
        409,
        'PAYMENT_ALREADY_PAID',
        'This payment is already Paid and cannot be modified or reversed.'
      );
    }

    const mismatchErrors: Record<string, string> = {};
    if (paymentId !== existing.paymentId) {
      mismatchErrors.paymentId = 'Payment ID does not match the existing Unpaid record.';
    }
    if (method !== existing.method) {
      mismatchErrors.method = 'Payment method does not match the existing Unpaid record.';
    }
    if (
      Math.abs(amount - existing.amount) > 0.001 ||
      Math.abs(amount - locked.quotedPrice) > 0.001
    ) {
      mismatchErrors.amount = `Verified amount must equal both the recorded amount and amount due (${Math.round(locked.quotedPrice).toLocaleString('en-US')} ₫).`;
    }

    const now = nowVN();
    const earliestAllowed = new Date(locked.startDateTime.getTime() - 7 * 24 * 3600 * 1000);
    if (verifiedPaidAt!.getTime() > now.getTime()) {
      mismatchErrors.paidAt = 'Verified payment time cannot be in the future.';
    } else if (verifiedPaidAt!.getTime() < earliestAllowed.getTime()) {
      mismatchErrors.paidAt = 'Verified payment time is outside the valid receipt window for this booking.';
    }

    if (Object.keys(mismatchErrors).length > 0) {
      throw new AppError(
        400,
        'RECEIPT_MISMATCH',
        'Receipt verification failed. Confirm original counter evidence before retrying.',
        { fieldErrors: mismatchErrors }
      );
    }

    const updated = await markUnpaidPaymentAsPaid(
      tx,
      existing.paymentId,
      locked.bookingId,
      verifiedPaidAt!
    );
    if (updated !== 1) {
      throw new AppError(409, 'UPDATE_CONFLICT', 'Payment status was modified concurrently.');
    }

    return {
      paymentId: existing.paymentId,
      bookingId: locked.bookingId,
      amount: existing.amount,
      method: existing.method,
      status: 'Paid' as const,
      paidAt: formatIsoVN(verifiedPaidAt!),
      recordedBy: existing.recordedBy,
    };
  });
}
