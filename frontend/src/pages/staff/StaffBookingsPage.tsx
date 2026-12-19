import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { ConfirmActionDialog } from '@/components/ConfirmActionDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  completeBookingApi,
  confirmBookingApi,
  getStaffBookingApi,
  listStaffBookingsApi,
  recordArrivalApi,
  rejectBookingApi,
} from '@/api/staff.api';
import { toApiError } from '@/api/http';
import {
  formatCourtShortCode,
  formatDateShort,
  formatSessionRange,
  formatVnd,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import type { CourtItem, StaffBooking } from '@/types/contracts';

const STATUS_TABS = ['All', 'Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'] as const;

type StaffRowAction = {
  type: 'confirm' | 'reject' | 'arrival' | 'complete';
  booking: StaffBooking;
};

export function StaffBookingsPage() {
  const location = useLocation();
  const initialNotice =
    (location.state as { paymentNotice?: string } | null)?.paymentNotice ?? null;

  const [dateInput, setDateInput] = useState('');
  const [courtInput, setCourtInput] = useState('ALL');
  const [searchInput, setSearchInput] = useState('');

  const [appliedDate, setAppliedDate] = useState('');
  const [appliedCourt, setAppliedCourt] = useState('ALL');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [activeStatus, setActiveStatus] = useState<(typeof STATUS_TABS)[number]>('All');

  const [bookings, setBookings] = useState<StaffBooking[]>([]);
  const [courts, setCourts] = useState<CourtItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(initialNotice);

  const [pendingAction, setPendingAction] = useState<StaffRowAction | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listStaffBookingsApi({
        date: appliedDate || undefined,
        courtCode: appliedCourt,
        status: activeStatus,
        q: appliedSearch || undefined,
      });
      setBookings(data.bookings);
      setCourts(data.courts);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [appliedDate, appliedCourt, activeStatus, appliedSearch]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    const onFocus = () => void loadBookings();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadBookings]);

  function handleApplyFilters(e: React.FormEvent) {
    e.preventDefault();
    setAppliedDate(dateInput);
    setAppliedCourt(courtInput);
    setAppliedSearch(searchInput);
  }

  function handleResetFilters() {
    setDateInput('');
    setCourtInput('ALL');
    setSearchInput('');
    setAppliedDate('');
    setAppliedCourt('ALL');
    setAppliedSearch('');
    setActiveStatus('All');
  }

  async function openVerifiedAction(type: StaffRowAction['type'], bookingId: string) {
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
          `Booking ${bookingId} changed since this list loaded and is no longer eligible for this action. List refreshed.`
        );
        await loadBookings();
        return;
      }
      setPendingAction({ type, booking: fresh });
    } catch (err) {
      setBannerError(toApiError(err).message);
      await loadBookings();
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
        setNotice(`Booking ${id} rejected and time slot released.`);
      } else if (pendingAction.type === 'arrival') {
        await recordArrivalApi(id);
        setNotice(`Arrival recorded for ${id}.`);
      } else {
        await completeBookingApi(id);
        setNotice(`Booking ${id} marked as Completed.`);
      }
      setPendingAction(null);
      await loadBookings();
    } catch (err) {
      setActionError(toApiError(err).message);
    } finally {
      setSubmitting(false);
    }
  }

  const hasActiveFilters =
    Boolean(appliedDate) || appliedCourt !== 'ALL' || Boolean(appliedSearch) || activeStatus !== 'All';

  const dialogConfig = pendingAction
    ? {
        confirm: {
          title: 'Confirm booking?',
          description: 'Confirming keeps the court reserved for this customer.',
          confirmLabel: 'Confirm booking',
          variant: 'default' as const,
        },
        reject: {
          title: 'Reject booking?',
          description: 'Rejecting frees the court slot while keeping the booking in history.',
          confirmLabel: 'Reject booking',
          variant: 'danger' as const,
        },
        arrival: {
          title: 'Record customer arrival?',
          description: 'Confirm customer identity and booking ID at the reception desk.',
          confirmLabel: 'Confirm check in',
          variant: 'default' as const,
        },
        complete: {
          title: 'Complete booking?',
          description: 'Verify the session has ended and full payment has been received.',
          confirmLabel: 'Complete booking',
          variant: 'default' as const,
        },
      }[pendingAction.type]
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[32px] font-bold text-[#142E29]">Bookings</h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">
          Find a booking to review, check in or settle.
        </p>
      </div>

      {notice && <InlineAlert variant="success" message={notice} />}
      {bannerError && <InlineAlert variant="error" message={bannerError} />}

      <div className="rc-card p-6 space-y-5">
        {/* Filter bar */}
        <form
          onSubmit={handleApplyFilters}
          className="grid grid-cols-1 items-end gap-3 md:grid-cols-[190px_190px_minmax(0,1fr)_auto]"
        >
          <div>
            <label htmlFor="staff-filter-date" className="block text-[13px] text-[#5C706A]">
              Date
            </label>
            <Input
              id="staff-filter-date"
              type="date"
              value={dateInput}
              onChange={(e) => setDateInput(e.target.value)}
              className="mt-1"
            />
          </div>

          <div>
            <label htmlFor="staff-filter-court" className="block text-[13px] text-[#5C706A]">
              Court
            </label>
            <select
              id="staff-filter-court"
              value={courtInput}
              onChange={(e) => setCourtInput(e.target.value)}
              className="mt-1 h-[44px] w-full rounded-[10px] border border-[#DCE4DF] bg-white px-3 text-[15px] text-[#142E29]"
            >
              <option value="ALL">All courts</option>
              {courts.map((c) => (
                <option key={c.courtCode} value={c.courtCode}>
                  {c.name} ({c.courtCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="staff-filter-q" className="block text-[13px] text-[#5C706A]">
              Booking or customer
            </label>
            <Input
              id="staff-filter-q"
              placeholder="Search ID, name or username..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="mt-1"
            />
          </div>

          <div className="flex gap-2">
            <Button type="submit" className="h-[44px]">
              Apply filters
            </Button>
            {hasActiveFilters && (
              <Button type="button" variant="outline" className="h-[44px]" onClick={handleResetFilters}>
                Clear
              </Button>
            )}
          </div>
        </form>

        {/* Status tabs */}
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Booking status filter">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeStatus === tab}
              onClick={() => setActiveStatus(tab)}
              className={cn(
                'rounded-[10px] px-4 py-2 text-[14px] font-bold transition-colors cursor-pointer',
                activeStatus === tab
                  ? 'bg-[#DFF2EA] text-[#00694E]'
                  : 'text-[#4B615B] hover:bg-[#F4F6F2]'
              )}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <LoadingState message="Loading bookings..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadBookings()} />
        ) : bookings.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? 'No matching bookings' : 'No bookings found'}
            description={
              hasActiveFilters
                ? 'Try clearing or adjusting your date, court, status, or search filters.'
                : 'New customer reservations will appear here.'
            }
            action={
              hasActiveFilters ? (
                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                  Reset filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-[14px]">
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
                {bookings.map((b) => (
                  <tr key={b.bookingId} className="hover:bg-[#FAFBF9]">
                    <td className="px-4 py-4 font-bold text-[#142E29]">{b.bookingId}</td>
                    <td className="px-4 py-4 text-[#142E29]">{b.customerName}</td>
                    <td className="px-4 py-4 whitespace-nowrap tabular-nums">
                      <span className="font-medium text-[#142E29]">
                        {formatCourtShortCode(b.courtCode)} ·{' '}
                        {formatSessionRange(b.startDateTime, b.endDateTime)}
                      </span>
                      <div className="text-[12px] text-[#5C706A]">
                        {formatDateShort(b.startDateTime)}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-4 text-[#142E29]">
                      {b.arrivedAt ? 'Checked in' : <span className="text-[#7D8E88]">—</span>}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        {(b.status === 'Confirmed' ||
                          b.status === 'Completed' ||
                          b.paymentId !== null) && !b.canReviewCancellation ? (
                          <Button asChild variant="outline" size="sm">
                            <Link
                              to={`/staff/bookings/${encodeURIComponent(b.bookingId)}/payment/details`}
                            >
                              Details
                            </Link>
                          </Button>
                        ) : (
                          <span className="text-[#5C706A]">{b.paymentStatus}</span>
                        )}
                        {b.paymentStatus === 'Paid' && (
                          <StatusBadge status="Paid" />
                        )}
                      </div>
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
                          !b.canComplete && (
                            <span className="text-[13px] text-[#5C706A]">
                              {b.statusHint ?? '—'}
                            </span>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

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
                { label: 'Amount due', value: formatVnd(pendingAction.booking.quotedPrice) },
                { label: 'Payment status', value: pendingAction.booking.paymentStatus },
              ]
            : []
        }
      />
    </div>
  );
}
