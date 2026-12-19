import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookingTable } from '@/components/BookingTable';
import { CancellationDialog } from '@/components/CancellationDialog';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { listMyBookingsApi } from '@/api/bookings.api';
import { toApiError } from '@/api/http';
import type { CustomerBooking } from '@/types/contracts';

export function MyBookingsPage() {
  const location = useLocation();
  const initialNotice =
    (location.state as { bookingCreatedMessage?: string } | null)?.bookingCreatedMessage ?? null;

  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(initialNotice);
  const [cancelTarget, setCancelTarget] = useState<CustomerBooking | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await listMyBookingsApi();
      setBookings(list);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
    const onFocus = () => void loadBookings();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadBookings]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold text-[#142E29]">My bookings</h1>
          <p className="mt-1 text-[15px] text-[#5C706A]">
            Your upcoming and past court reservations.
          </p>
        </div>
        <Button asChild>
          <Link to="/courts">Book a court</Link>
        </Button>
      </div>

      {notice && <InlineAlert variant="success" message={notice} />}

      {loading ? (
        <LoadingState message="Loading your bookings..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadBookings()} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="You have no bookings yet"
          description="Browse available courts to reserve your first badminton session."
          action={
            <Button asChild>
              <Link to="/courts">Browse courts</Link>
            </Button>
          }
        />
      ) : (
        <div className="rc-card p-4 sm:p-6">
          <BookingTable
            bookings={bookings}
            onRequestCancellation={(b) => setCancelTarget(b)}
          />
        </div>
      )}

      <CancellationDialog
        bookingId={cancelTarget?.bookingId ?? null}
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        onSubmitted={(res) => {
          setNotice(
            `Cancellation request for ${res.bookingId} recorded as ${res.category} (Awaiting review).`
          );
          void loadBookings();
        }}
      />
    </div>
  );
}

