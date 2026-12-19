import { getPool, withTransaction } from '../config/db.js';
import { AppError } from '../lib/AppError.js';
import {
  FOUR_HOURS_MS,
  classifyCancellation,
  formatIsoVN,
  nowVN,
} from '../lib/time.js';
import {
  approveCancellationRequest,
  declineCancellationRequest,
  findBookingById,
  findEnrichedBookingById,
  listPendingCancellations,
  submitCancellationRequest,
  type EnrichedBookingRow,
} from '../repositories/bookings.repository.js';
import { findCourtByCode } from '../repositories/courts.repository.js';
import type { BookingRow, CancellationCategory } from '../types/domain.js';

export interface CancellationSubmissionEvaluation {
  eligible: boolean;
  blockReason: string | null;
  freeDeadline: Date;
  estimatedCategory: CancellationCategory;
  replacesRejectedRequest: boolean;
}

export interface CancellationDecisionEvaluation {
  canApprove: boolean;
  canDecline: boolean;
  blockApproveReason: string | null;
  category: CancellationCategory | null;
}

/**
 * Shared UC16 eligibility check for customer cancellation submission.
 */
export function evaluateCancellationSubmission(
  booking: BookingRow,
  nowInstant: Date
): CancellationSubmissionEvaluation {
  const freeDeadline = new Date(booking.startDateTime.getTime() - FOUR_HOURS_MS);
  const estimatedCategory = classifyCancellation(nowInstant, booking.startDateTime);
  const replacesRejectedRequest = booking.requestStatus === 'Rejected';

  if (booking.status !== 'Pending' && booking.status !== 'Confirmed') {
    return {
      eligible: false,
      blockReason: `Bookings with status ${booking.status} cannot be cancelled.`,
      freeDeadline,
      estimatedCategory,
      replacesRejectedRequest: false,
    };
  }

  if (booking.requestStatus === 'Awaiting Review') {
    return {
      eligible: false,
      blockReason: 'A cancellation request is already awaiting reception review.',
      freeDeadline,
      estimatedCategory,
      replacesRejectedRequest: false,
    };
  }

  if (booking.arrivedAt !== null) {
    return {
      eligible: false,
      blockReason: 'Cancellation is not allowed after check-in has been recorded.',
      freeDeadline,
      estimatedCategory,
      replacesRejectedRequest: false,
    };
  }

  if (nowInstant.getTime() >= booking.startDateTime.getTime()) {
    return {
      eligible: false,
      blockReason: 'Cancellation is not allowed once the booking start time has been reached.',
      freeDeadline,
      estimatedCategory,
      replacesRejectedRequest: false,
    };
  }

  return {
    eligible: true,
    blockReason: null,
    freeDeadline,
    estimatedCategory,
    replacesRejectedRequest,
  };
}

/**
 * Shared UC16 re-check for Reception Staff decision on an Awaiting Review cancellation request.
 * Preserves the saved category from submittedAt; never recalculates Free/Late at review time.
 */
export function evaluateCancellationDecision(
  booking: BookingRow,
  nowInstant: Date
): CancellationDecisionEvaluation {
  if (booking.requestStatus !== 'Awaiting Review') {
    return {
      canApprove: false,
      canDecline: false,
      blockApproveReason: 'This cancellation request is no longer awaiting review.',
      category: booking.category,
    };
  }

  if (booking.status !== 'Pending' && booking.status !== 'Confirmed') {
    return {
      canApprove: false,
      canDecline: true,
      blockApproveReason: `Booking is already ${booking.status} and can no longer be cancelled.`,
      category: booking.category,
    };
  }

  if (booking.arrivedAt !== null) {
    return {
      canApprove: false,
      canDecline: true,
      blockApproveReason: 'Customer has already checked in. Close this request by declining with a reason.',
      category: booking.category,
    };
  }

  if (nowInstant.getTime() >= booking.startDateTime.getTime()) {
    return {
      canApprove: false,
      canDecline: true,
      blockApproveReason: 'The booking start time has already passed. Close this request by declining with a reason.',
      category: booking.category,
    };
  }

  const savedCategory = booking.category;
  if (savedCategory === 'Free') {
    return {
      canApprove: true,
      canDecline: false,
      blockApproveReason: null,
      category: 'Free',
    };
  }

  return {
    canApprove: true,
    canDecline: true,
    blockApproveReason: null,
    category: savedCategory,
  };
}

export async function getCustomerCancellationPreview(
  bookingId: string,
  customerId: string
) {
  const booking = await findEnrichedBookingById(getPool(), bookingId);
  if (!booking || booking.customerId !== customerId) {
    throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
  }

  const now = nowVN();
  const evalResult = evaluateCancellationSubmission(booking, now);

  return {
    bookingId: booking.bookingId,
    courtCode: booking.courtCode,
    courtName: booking.courtName,
    startDateTime: formatIsoVN(booking.startDateTime),
    endDateTime: formatIsoVN(booking.endDateTime),
    bookingStatus: booking.status,
    freeDeadline: formatIsoVN(evalResult.freeDeadline),
    serverNow: formatIsoVN(now),
    estimatedCategory: evalResult.estimatedCategory,
    eligible: evalResult.eligible,
    blockReason: evalResult.blockReason,
    replacesRejectedRequest: evalResult.replacesRejectedRequest,
  };
}

export async function submitCustomerCancellation(
  bookingId: string,
  customerId: string
) {
  return withTransaction(async (tx) => {
    const initial = await findBookingById(tx, bookingId);
    if (!initial || initial.customerId !== customerId) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    // Consistent lock order: COURT -> BOOKING
    await findCourtByCode(tx, initial.courtCode, true);
    const locked = await findBookingById(tx, bookingId, true);
    if (!locked || locked.customerId !== customerId) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    const submittedAt = nowVN();
    const evalResult = evaluateCancellationSubmission(locked, submittedAt);
    if (!evalResult.eligible) {
      throw new AppError(
        409,
        'CANCELLATION_NOT_ELIGIBLE',
        evalResult.blockReason ?? 'This booking is not eligible for cancellation.'
      );
    }

    const savedCategory = classifyCancellation(submittedAt, locked.startDateTime);
    const rows = await submitCancellationRequest(tx, bookingId, submittedAt, savedCategory);
    if (rows !== 1) {
      throw new AppError(
        409,
        'CANCELLATION_CONFLICT',
        'Could not submit cancellation request due to a concurrent change.'
      );
    }

    return {
      bookingId: locked.bookingId,
      bookingStatus: locked.status,
      requestStatus: 'Awaiting Review' as const,
      submittedAt: formatIsoVN(submittedAt),
      category: savedCategory,
    };
  });
}

export function formatStaffCancellationItem(row: EnrichedBookingRow, nowInstant: Date) {
  const decisionEval = evaluateCancellationDecision(row, nowInstant);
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
    bookingStatus: row.status,
    arrivedAt: row.arrivedAt ? formatIsoVN(row.arrivedAt) : null,
    requestStatus: row.requestStatus,
    submittedAt: row.submittedAt ? formatIsoVN(row.submittedAt) : null,
    category: row.category,
    reason: row.reason,
    canApprove: decisionEval.canApprove,
    canDecline: decisionEval.canDecline,
    blockApproveReason: decisionEval.blockApproveReason,
  };
}

export async function getStaffCancellationQueue() {
  const rows = await listPendingCancellations(getPool());
  const now = nowVN();
  return rows.map((row) => formatStaffCancellationItem(row, now));
}

export async function getStaffCancellationById(bookingId: string) {
  const row = await findEnrichedBookingById(getPool(), bookingId);
  if (!row || !row.requestStatus) {
    throw new AppError(404, 'CANCELLATION_NOT_FOUND', 'Cancellation request not found.');
  }
  return formatStaffCancellationItem(row, nowVN());
}

export async function processStaffCancellationDecision(
  bookingId: string,
  input: { decision?: unknown; reason?: unknown }
) {
  const decision = input.decision;
  if (decision !== 'Approve' && decision !== 'Decline') {
    throw new AppError(400, 'INVALID_DECISION', 'Decision must be Approve or Decline.');
  }

  const trimmedReason = typeof input.reason === 'string' ? input.reason.trim() : '';
  if (decision === 'Decline') {
    if (!trimmedReason) {
      throw new AppError(400, 'REASON_REQUIRED', 'A reason is required when declining a cancellation request.', {
        fieldErrors: { reason: 'Enter a reason for declining this request.' },
      });
    }
    if (trimmedReason.length > 255) {
      throw new AppError(400, 'REASON_TOO_LONG', 'Reason must be at most 255 characters.', {
        fieldErrors: { reason: 'Reason must be at most 255 characters.' },
      });
    }
  }

  return withTransaction(async (tx) => {
    const initial = await findBookingById(tx, bookingId);
    if (!initial) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    // Lock order: COURT -> BOOKING
    await findCourtByCode(tx, initial.courtCode, true);
    const locked = await findBookingById(tx, bookingId, true);
    if (!locked) {
      throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found.');
    }

    if (locked.requestStatus !== 'Awaiting Review') {
      throw new AppError(
        409,
        'ALREADY_PROCESSED',
        'This cancellation request has already been processed.'
      );
    }

    const now = nowVN();
    const decisionEval = evaluateCancellationDecision(locked, now);

    if (decision === 'Approve') {
      if (!decisionEval.canApprove) {
        throw new AppError(
          409,
          'CANNOT_APPROVE',
          decisionEval.blockApproveReason ?? 'This cancellation request can no longer be approved.'
        );
      }

      const updated = await approveCancellationRequest(tx, bookingId);
      if (updated !== 1) {
        throw new AppError(409, 'ALREADY_PROCESSED', 'Cancellation request could not be approved.');
      }

      return {
        bookingId: locked.bookingId,
        bookingStatus: 'Cancelled' as const,
        requestStatus: 'Approved' as const,
        category: locked.category,
        reason: null,
      };
    }

    // Decline path
    if (!decisionEval.canDecline) {
      throw new AppError(
        409,
        'CANNOT_DECLINE',
        'Eligible Free cancellation requests qualify under policy and must be approved.'
      );
    }

    const updated = await declineCancellationRequest(tx, bookingId, trimmedReason);
    if (updated !== 1) {
      throw new AppError(409, 'ALREADY_PROCESSED', 'Cancellation request could not be declined.');
    }

    return {
      bookingId: locked.bookingId,
      bookingStatus: locked.status,
      requestStatus: 'Rejected' as const,
      category: locked.category,
      reason: trimmedReason,
    };
  });
}
