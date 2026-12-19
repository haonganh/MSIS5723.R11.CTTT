import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatCards } from '@/components/StatCards';
import { StatusBadge } from '@/components/StatusBadge';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { ConfirmActionDialog } from '@/components/ConfirmActionDialog';
import { Button } from '@/components/ui/button';
import {
  completeBookingApi,
  confirmBookingApi,
  getStaffBookingApi,
  getStaffOverviewApi,
  recordArrivalApi,
  rejectBookingApi,
} from '@/api/staff.api';
import { toApiError } from '@/api/http';
import {
  formatDateFullWeekday,
  formatDateShort,
  formatSessionRange,
  formatVnd,
} from '@/lib/format';
import type { StaffBooking, StaffOverviewResponse } from '@/types/contracts';

type StaffQuickAction = {
  type: 'confirm' | 'reject' | 'arrival' | 'complete';
  booking: StaffBooking;
};

export function StaffOverviewPage() {
  const [overview, setOverview] = useState<StaffOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<StaffQuickAction | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getStaffOverviewApi();
      setOverview(data);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
    const onFocus = () => void loadOverview();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadOverview]);

  async function openVerifiedAction(type: StaffQuickAction['type'], bookingId: string) {
    setActionError(null);
    setBannerError(null);
    try {
      const fresh = await getStaffBookingApi(bookingId);
      const stillEligible =
        (type === 'confirm' && fresh.canConfirm) ||
        (type === 'reject' && fresh.canReject) ||
        (type === 'arrival' && fresh.canCheckIn) ||
        (type === 'complete' && fresh.canComplete);
      if (!stillEligible) {
        setBannerError(
          `Booking ${bookingId} changed since this queue loaded and is no longer eligible for this action. Queue refreshed.`
        );
        await loadOverview();
        return;
      }
      setPendingAction({ type, booking: fresh });
    } catch (err) {
      setBannerError(toApiError(err).message);
      await loadOverview();
    }
  }

  async function handleConfirmAction() {
    if (!pendingAction || submitting) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const id = pendingAction.booking.bookingId;
      if (pendingAction.type === 'confirm') {
        await confirmBookingApi(id);
        setNotice(`Booking ${id} confirmed.`);
      } else if (pendingAction.type === 'reject') {
        await rejectBookingApi(id);
        setNotice(`Booking ${id} rejected and court slot released.`);
      } else if (pendingAction.type === 'arrival') {
        await recordArrivalApi(id);
        setNotice(`Customer arrival recorded for ${id}.`);
      } else {
        await completeBookingApi(id);
        setNotice(`Booking ${id} marked as Completed.`);
      }
      setPendingAction(null);
      await loadOverview();
    } catch (err) {
      setActionError(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  const dialogConfig = pendingAction
    ? {
        confirm: {
          title: 'Confirm booking?',
          description: 'Verify the booking details before confirming this reservation.',
          confirmLabel: 'Confirm booking',
          variant: 'default' as const,
        },
        reject: {
          title: 'Reject booking?',
          description: 'Rejecting releases the court time slot while preserving booking history.',
          confirmLabel: 'Reject booking',
          variant: 'danger' as const,
        },
        arrival: {
          title: 'Record customer arrival?',
          description: 'Verify the customer name and booking ID at reception before checking in.',
          confirmLabel: 'Confirm check in',
          variant: 'default' as const,
        },
        complete: {
          title: 'Complete booking?',
          description: 'Confirm that play has ended and verified full payment has been received.',
          confirmLabel: 'Mark as Completed',
          variant: 'default' as const,
        },
      }[pendingAction.type]
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold text-[#142E29]">Today at reception</h1>
          <p className="mt-1 text-[15px] text-[#5C706A]">
            {overview ? formatDateFullWeekday(overview.todayDate) : 'Vietnam time (GMT+7)'}
          </p>
        </div>
        <Button asChild>
          <Link to="/staff/bookings">View bookings →</Link>
        </Button>
      </div>

      {notice && <InlineAlert variant="success" message={notice} />}
      {bannerError && <InlineAlert variant="error" message={bannerError} />}

      {loading ? (
        <LoadingState message="Loading reception overview..." />
      ) : error || !overview ? (
        <ErrorState
          message={error ?? 'Unable to load overview.'}
          onRetry={() => void loadOverview()}
        />
      ) : (
        <>
          <StatCards
            items={[
              { label: 'Bookings today', value: overview.stats.bookingsToday, highlight: true },
              { label: 'Pending', value: overview.stats.pendingCount },
              { label: 'Checked in', value: overview.stats.checkedInCount },
              { label: 'Awaiting review', value: overview.stats.awaitingReviewCount },
            ]}
          />

          <section className="rc-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[20px] font-bold text-[#142E29]">Reception queue</h2>
              <Button asChild variant="outline" size="sm">
                <Link to="/staff/cancellations">
                  Cancellation requests
                  {overview.stats.awaitingReviewCount > 0
                    ? ` (${overview.stats.awaitingReviewCount})`
                    : ''}
                </Link>
              </Button>
            </div>

            {overview.receptionQueue.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="Reception queue is clear"
                  description="There are no pending or active bookings requiring immediate action."
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="bg-[#F3F5F3] text-[#5C706A]">
                      <th className="rounded-l-[10px] px-4 py-3 font-bold">Booking</th>
                      <th className="px-4 py-3 font-bold">Customer</th>
                      <th className="px-4 py-3 font-bold">Court &amp; time</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                      <th className="px-4 py-3 font-bold">Arrival</th>
                      <th className="px-4 py-3 font-bold">Payment</th>
                      <th className="rounded-r-[10px] px-4 py-3 font-bold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EDE9]">
                    {overview.receptionQueue.map((b) => (
                      <tr key={b.bookingId} className="hover:bg-[#FAFBF9]">
                        <td className="px-4 py-4 font-bold text-[#142E29]">{b.bookingId}</td>
                        <td className="px-4 py-4 text-[#142E29]">{b.customerName}</td>
                        <td className="px-4 py-4">
                          <div className="font-medium text-[#142E29]">{b.courtName}</div>
                          <div className="text-[12px] text-[#5C706A] tabular-nums">
                            {formatDateShort(b.startDateTime)} ·{' '}
                            {formatSessionRange(b.startDateTime, b.endDateTime)}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-4 py-4 text-[#142E29]">
                          {b.arrivedAt ? 'Checked in' : <span className="text-[#7D8E88]">—</span>}
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-medium text-[#142E29] tabular-nums">
                            {formatVnd(b.quotedPrice)}
                          </div>
                          <div className="text-[12px] text-[#5C706A]">{b.paymentStatus}</div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap items-center gap-2">
                            {b.canReviewCancellation && (
                              <Button asChild variant="outline" size="sm">
                                <Link to="/staff/cancellations">Review</Link>
                              </Button>
                            )}
                            {b.canConfirm && (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => void openVerifiedAction('confirm', b.bookingId)}
                              >
                                Confirm
                              </Button>
                            )}
                            {b.canReject && (
                              <Button
                                type="button"
                                variant="dangerOutline"
                                size="sm"
                                onClick={() => void openVerifiedAction('reject', b.bookingId)}
                              >
                                Reject
                              </Button>
                            )}
                            {b.canCheckIn && (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => void openVerifiedAction('arrival', b.bookingId)}
                              >
                                Check in
                              </Button>
                            )}
                            {b.canRecordPayment && (
                              <Button asChild size="sm">
                                <Link to={`/staff/bookings/${encodeURIComponent(b.bookingId)}/payment`}>
                                  Record payment
                                </Link>
                              </Button>
                            )}
                            {b.canUpdatePaymentStatus && (
                              <Button asChild variant="outline" size="sm">
                                <Link
                                  to={`/staff/bookings/${encodeURIComponent(b.bookingId)}/payment/details`}
                                >
                                  Details
                                </Link>
                              </Button>
                            )}
                            {b.canComplete && (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => void openVerifiedAction('complete', b.bookingId)}
                              >
                                Complete
                              </Button>
                            )}
                            {!b.canReviewCancellation &&
                              !b.canConfirm &&
                              !b.canCheckIn &&
                              !b.canRecordPayment &&
                              !b.canUpdatePaymentStatus &&
                              !b.canComplete &&
                              b.statusHint && (
                                <span className="text-[13px] text-[#5C706A]">{b.statusHint}</span>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <ConfirmActionDialog
        open={pendingAction !== null}
        title={dialogConfig?.title ?? ''}
        description={dialogConfig?.description}
        confirmLabel={dialogConfig?.confirmLabel ?? 'Confirm'}
        confirmVariant={dialogConfig?.variant ?? 'default'}
        submitting={submitting}
        error={actionError}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void handleConfirmAction()}
        details={
          pendingAction
            ? [
                { label: 'Booking ID', value: pendingAction.booking.bookingId },
                {
                  label: 'Customer',
                  value: `${pendingAction.booking.customerName} (${pendingAction.booking.customerUsername})`,
                },
                { label: 'Court', value: pendingAction.booking.courtName },
                {
                  label: 'Session',
                  value: `${formatDateShort(pendingAction.booking.startDateTime)} · ${formatSessionRange(
                    pendingAction.booking.startDateTime,
                    pendingAction.booking.endDateTime
                  )}`,
                },
                { label: 'Amount', value: formatVnd(pendingAction.booking.quotedPrice) },
                { label: 'Payment', value: pendingAction.booking.paymentStatus },
              ]
            : []
        }
      />
    </div>
  );
}
