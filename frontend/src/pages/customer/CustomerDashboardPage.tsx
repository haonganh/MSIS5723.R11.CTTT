import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Hero } from '@/components/Hero';
import { StatCards } from '@/components/StatCards';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { CancellationDialog } from '@/components/CancellationDialog';
import { getHomeSummaryApi } from '@/api/courts.api';
import { listMyBookingsApi } from '@/api/bookings.api';
import { toApiError } from '@/api/http';
import { formatDateShort, formatSessionRange, formatVnd } from '@/lib/format';
import type { CustomerBooking, HomeSummary } from '@/types/contracts';

export function CustomerDashboardPage() {
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sum, list] = await Promise.all([getHomeSummaryApi(), listMyBookingsApi()]);
      setSummary(sum);
      setBookings(list);
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    const onFocus = () => void loadData();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [loadData]);

  const activeBookings = bookings
    .filter((b) => b.status === 'Pending' || b.status === 'Confirmed')
    .slice(0, 2);

  return (
    <div className="space-y-6">
      <Hero
        eyebrow={`INDOOR BADMINTON  /  ${summary?.openingHoursLabel ?? '06:00 – 22:00'}`}
        titleLine1="Welcome back."
        titleLine2="Ready to play?"
        subtitle="Choose a time, reserve your court and pay at reception."
        ctaLabel="Find a court →"
        ctaTo="/courts"
      />

      {notice && <InlineAlert variant="success" message={notice} />}

      {loading ? (
        <LoadingState message="Loading your dashboard..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadData()} />
      ) : (
        <>
          {summary && (
            <StatCards
              items={[
                { label: 'Courts open', value: summary.courtsOpen, highlight: true },
                { label: 'Weekdays from', value: formatVnd(summary.weekdayMinRate) },
                { label: 'Weekends from', value: formatVnd(summary.weekendMinRate) },
                { label: 'Payment', value: summary.paymentLabel },
              ]}
            />
          )}

          <section className="rc-card p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[20px] font-bold text-[#142E29]">My reservations</h2>
              <Button asChild variant="outline" size="sm">
                <Link to="/my-bookings">View all</Link>
              </Button>
            </div>

            {activeBookings.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No active reservations"
                  description="Pick an available court and time slot to create your next reservation."
                  action={
                    <Button asChild size="sm">
                      <Link to="/courts">Browse courts</Link>
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
                  <thead>
                    <tr className="bg-[#F3F5F3] text-[#5C706A]">
                      <th className="rounded-l-[10px] px-4 py-3 font-bold">Booking</th>
                      <th className="px-4 py-3 font-bold">Date</th>
                      <th className="px-4 py-3 font-bold">Court &amp; time</th>
                      <th className="px-4 py-3 font-bold">Status</th>
                      <th className="px-4 py-3 font-bold">Arrival</th>
                      <th className="px-4 py-3 font-bold">Payment</th>
                      <th className="rounded-r-[10px] px-4 py-3 font-bold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7EDE9]">
                    {activeBookings.map((b) => (
                      <tr key={b.bookingId}>
                        <td className="px-4 py-4 font-bold text-[#142E29]">
                          <Link
                            to={`/my-bookings/${encodeURIComponent(b.bookingId)}`}
                            className="hover:underline"
                          >
                            {b.bookingId}
                          </Link>
                        </td>
                        <td className="px-4 py-4">{formatDateShort(b.startDateTime)}</td>
                        <td className="px-4 py-4">
                          <div className="font-medium text-[#142E29]">{b.courtName}</div>
                          <div className="text-[12px] text-[#5C706A] tabular-nums">
                            {formatSessionRange(b.startDateTime, b.endDateTime)}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-4 py-4 text-[#5C706A]">
                          {b.arrivedAt ? 'Checked in' : '—'}
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-medium text-[#142E29] tabular-nums">
                            {formatVnd(b.quotedPrice)}
                          </div>
                          <div className="text-[12px] text-[#5C706A]">{b.paymentStatus}</div>
                        </td>
                        <td className="px-4 py-4">
                          {b.requestStatus === 'Awaiting Review' ? (
                            <StatusBadge status="Awaiting Review" />
                          ) : b.canRequestCancellation ? (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setCancelTargetId(b.bookingId)}
                            >
                              Request Cancellation
                            </Button>
                          ) : (
                            <Button asChild variant="outline" size="sm">
                              <Link to={`/my-bookings/${encodeURIComponent(b.bookingId)}`}>
                                View details
                              </Link>
                            </Button>
                          )}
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

      <CancellationDialog
        bookingId={cancelTargetId}
        open={cancelTargetId !== null}
        onOpenChange={(open) => {
          if (!open) setCancelTargetId(null);
        }}
        onSubmitted={(res) => {
          setNotice(
            `Cancellation request for ${res.bookingId} saved as ${res.category} (Awaiting review).`
          );
          void loadData();
        }}
      />
    </div>
  );
}

