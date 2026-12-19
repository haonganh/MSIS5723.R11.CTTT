import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '@/components/StatusBadge';
import { CancellationDialog } from '@/components/CancellationDialog';
import { ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { getMyBookingDetailsApi } from '@/api/bookings.api';
import { toApiError } from '@/api/http';
import {
  formatDateMedium,
  formatDateTimeFull,
  formatSessionRange,
  formatVnd,
} from '@/lib/format';
import type { CustomerBooking } from '@/types/contracts';

export function BookingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [booking, setBooking] = useState<CustomerBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getMyBookingDetailsApi(id);
      setBooking(data);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  if (loading && !booking) {
    return (
      <div className="mx-auto max-w-[600px] py-4">
        <LoadingState message="Loading booking details..." />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-[600px] py-4 space-y-4">
        <ErrorState
          message={error ?? 'Booking not found.'}
          onRetry={() => void loadDetails()}
        />
        <Button asChild variant="outline">
          <Link to="/my-bookings">Back to my bookings</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[600px] py-4 space-y-5">
      <div>
        <h1 className="text-[32px] font-bold text-[#142E29]">Booking details</h1>
        <p className="mt-1 text-[15px] text-[#5C706A]">
          {booking.bookingId} · {formatDateMedium(booking.startDateTime)}
        </p>
      </div>

      {notice && <InlineAlert variant="success" message={notice} />}

      <div className="rc-card p-6 sm:p-8 space-y-6">
        <div className="space-y-3.5 text-[15px]">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#5C706A]">Booking status</span>
            <StatusBadge status={booking.status} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#5C706A]">Court</span>
            <span className="font-bold text-[#142E29]">{booking.courtName}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#5C706A]">Session</span>
            <span className="font-bold text-[#142E29] tabular-nums">
              {formatSessionRange(booking.startDateTime, booking.endDateTime)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#5C706A]">Quoted price</span>
            <span className="font-bold text-[#142E29] tabular-nums">
              {formatVnd(booking.quotedPrice)}
            </span>
          </div>
        </div>

        <div className="border-t border-[#DCE4DF] pt-5 space-y-3.5 text-[15px]">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#5C706A]">Arrival</span>
            <span className="font-bold text-[#142E29]">
              {booking.arrivedAt
                ? `Checked in (${formatDateTimeFull(booking.arrivedAt)})`
                : 'Not checked in'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-[#5C706A]">Payment</span>
            <span className="font-bold text-[#142E29]">
              {booking.paymentStatus === 'Paid'
                ? `Paid · ${booking.paymentMethod ?? ''} (${formatDateTimeFull(booking.paymentPaidAt)})`
                : 'Unpaid'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-[#5C706A]">Cancellation</span>
            <span className="font-bold text-[#142E29]">
              {booking.requestStatus ? (
                <StatusBadge status={booking.requestStatus} />
              ) : (
                'No request'
              )}
            </span>
          </div>

          {booking.requestStatus && (
            <div className="rounded-[12px] bg-[#F4F6F2] p-4 space-y-2 text-[14px]">
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#5C706A]">Submitted at</span>
                <span className="font-bold text-[#142E29] tabular-nums">
                  {formatDateTimeFull(booking.submittedAt)}
                </span>
              </div>
              {booking.category && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[#5C706A]">Saved category</span>
                  <StatusBadge status={booking.category} />
                </div>
              )}
              {booking.reason && (
                <div className="pt-1 border-t border-[#DCE4DF]">
                  <p className="text-[#5C706A]">Reception note</p>
                  <p className="mt-0.5 font-bold text-[#991B1B]">{booking.reason}</p>
                </div>
              )}
            </div>
          )}

          {!booking.canRequestCancellation &&
            booking.cancellationBlockReason &&
            booking.requestStatus !== 'Awaiting Review' && (
              <p className="text-[13px] text-[#5C706A]">{booking.cancellationBlockReason}</p>
            )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button asChild variant="outline">
            <Link to="/my-bookings">Back to my bookings</Link>
          </Button>
          {booking.requestStatus === 'Awaiting Review' ? (
            <StatusBadge status="Awaiting Review" />
          ) : booking.canRequestCancellation ? (
            <Button type="button" onClick={() => setCancelOpen(true)}>
              Request Cancellation
            </Button>
          ) : null}
        </div>
      </div>

      <CancellationDialog
        bookingId={booking.bookingId}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        onSubmitted={(res) => {
          setNotice(
            `Cancellation request submitted as ${res.category} (Awaiting review).`
          );
          void loadDetails();
        }}
      />
    </div>
  );
}

