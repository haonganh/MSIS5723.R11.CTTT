import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { BookingRow } from '../types/domain.js';
import { parseIsoVN } from '../lib/time.js';
import {
  evaluateCancellationDecision,
  evaluateCancellationSubmission,
} from './cancellations.service.js';

function makeBooking(overrides: Partial<BookingRow> = {}): BookingRow {
  return {
    bookingId: 'BKTEST01',
    customerId: 'U01',
    courtCode: 'C01',
    startDateTime: parseIsoVN('2026-12-21T18:00:00+07:00'),
    endDateTime: parseIsoVN('2026-12-21T20:00:00+07:00'),
    quotedPrice: 200000,
    status: 'Confirmed',
    arrivedAt: null,
    requestStatus: null,
    submittedAt: null,
    category: null,
    reason: null,
    ...overrides,
  };
}

describe('cancellations.service.ts (UC16 eligibility & decision rules)', () => {
  it('allows Pending and Confirmed bookings before start time and classifies Free vs Late at 4h exact mark', () => {
    const b = makeBooking({ status: 'Pending' });
    const at1400 = evaluateCancellationSubmission(b, parseIsoVN('2026-12-21T14:00:00+07:00'));
    assert.equal(at1400.eligible, true);
    assert.equal(at1400.estimatedCategory, 'Free');

    const at1401 = evaluateCancellationSubmission(b, parseIsoVN('2026-12-21T14:01:00+07:00'));
    assert.equal(at1401.eligible, true);
    assert.equal(at1401.estimatedCategory, 'Late');
  });

  it('blocks submission when already Awaiting Review, arrived, started, or Completed/Cancelled/Rejected', () => {
    const nowBefore = parseIsoVN('2026-12-21T13:00:00+07:00');
    const nowStarted = parseIsoVN('2026-12-21T18:00:00+07:00');

    assert.equal(evaluateCancellationSubmission(makeBooking({ requestStatus: 'Awaiting Review' }), nowBefore).eligible, false);
    assert.equal(evaluateCancellationSubmission(makeBooking({ arrivedAt: parseIsoVN('2026-12-21T17:50:00+07:00') }), nowBefore).eligible, false);
    assert.equal(evaluateCancellationSubmission(makeBooking(), nowStarted).eligible, false);
    assert.equal(evaluateCancellationSubmission(makeBooking({ status: 'Completed' }), nowBefore).eligible, false);
    assert.equal(evaluateCancellationSubmission(makeBooking({ status: 'Cancelled' }), nowBefore).eligible, false);
    assert.equal(evaluateCancellationSubmission(makeBooking({ status: 'Rejected' }), nowBefore).eligible, false);
  });

  it('keeps saved Free category at staff review time even if reviewed inside the 4-hour window', () => {
    const b = makeBooking({
      requestStatus: 'Awaiting Review',
      submittedAt: parseIsoVN('2026-12-21T14:00:00+07:00'),
      category: 'Free',
    });
    // Reviewed at 16:30 (1.5 hours before play, still before start time)
    const decisionState = evaluateCancellationDecision(b, parseIsoVN('2026-12-21T16:30:00+07:00'));
    assert.equal(decisionState.canApprove, true);
    assert.equal(decisionState.canDecline, false);
    assert.equal(decisionState.category, 'Free');
  });

  it('allows Approve or Decline for eligible Late request, and blocks Approve when session has started', () => {
    const lateBooking = makeBooking({
      requestStatus: 'Awaiting Review',
      submittedAt: parseIsoVN('2026-12-21T14:01:00+07:00'),
      category: 'Late',
    });
    const beforeStart = evaluateCancellationDecision(lateBooking, parseIsoVN('2026-12-21T17:00:00+07:00'));
    assert.equal(beforeStart.canApprove, true);
    assert.equal(beforeStart.canDecline, true);

    const afterStart = evaluateCancellationDecision(lateBooking, parseIsoVN('2026-12-21T18:00:00+07:00'));
    assert.equal(afterStart.canApprove, false);
    assert.equal(afterStart.canDecline, true);
    assert.ok(afterStart.blockApproveReason);
  });
});
