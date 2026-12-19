import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDateMedium, formatSessionRange } from '@/lib/format';
import type { CustomerBooking } from '@/types/contracts';

interface BookingTableProps {
  bookings: CustomerBooking[];
  onRequestCancellation: (booking: CustomerBooking) => void;
}

export function BookingTable({ bookings, onRequestCancellation }: BookingTableProps) {
  return (
    <>
      {/* Desktop / tablet table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-[14px]">
          <thead>
            <tr className="bg-[#F3F5F3] text-[#5C706A]">
              <th className="rounded-l-[10px] px-4 py-3 font-bold">Booking</th>
              <th className="px-4 py-3 font-bold">Date</th>
              <th className="px-4 py-3 font-bold">Court &amp; time</th>
              <th className="px-4 py-3 font-bold">Status</th>
              <th className="px-4 py-3 font-bold">Payment</th>
              <th className="px-4 py-3 font-bold">Cancellation</th>
              <th className="rounded-r-[10px] px-4 py-3 font-bold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7EDE9]">
            {bookings.map((b) => (
              <tr key={b.bookingId} className="hover:bg-[#FAFBF9]">
                <td className="px-4 py-4 font-bold text-[#142E29]">{b.bookingId}</td>
                <td className="px-4 py-4 text-[#142E29] whitespace-nowrap">
                  {formatDateMedium(b.startDateTime)}
                </td>
                <td className="px-4 py-4 text-[#142E29] whitespace-nowrap">
                  {b.courtName} · {formatSessionRange(b.startDateTime, b.endDateTime)}
                </td>
                <td className="px-4 py-4">
                  <StatusBadge status={b.status} />
                </td>
                <td className="px-4 py-4 text-[#142E29]">{b.paymentStatus}</td>
                <td className="px-4 py-4">
                  {b.requestStatus ? (
                    <StatusBadge status={b.requestStatus} />
                  ) : (
                    <span className="text-[#7D8E88]">—</span>
                  )}
                </td>
                <td className="px-4 py-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link to={`/my-bookings/${encodeURIComponent(b.bookingId)}`}>
                        View details
                      </Link>
                    </Button>
                    {b.canRequestCancellation && (
                      <Button
                        type="button"
                        variant="default"
                        size="sm"
                        onClick={() => onRequestCancellation(b)}
                      >
                        Request Cancellation
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card list (390px) — keeps Request Cancellation directly visible */}
      <div className="flex flex-col gap-3 md:hidden">
        {bookings.map((b) => (
          <div
            key={b.bookingId}
            className="rounded-[14px] border border-[#DCE4DF] bg-white p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[15px] font-bold text-[#142E29]">{b.bookingId}</p>
                <p className="mt-0.5 text-[13px] text-[#5C706A]">
                  {formatDateMedium(b.startDateTime)} · {b.courtName}
                </p>
                <p className="text-[13px] font-medium text-[#142E29] tabular-nums">
                  {formatSessionRange(b.startDateTime, b.endDateTime)}
                </p>
              </div>
              <StatusBadge status={b.status} />
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[13px] text-[#5C706A]">
              <span>
                Payment: <strong className="text-[#142E29]">{b.paymentStatus}</strong>
              </span>
              {b.requestStatus && <StatusBadge status={b.requestStatus} />}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button asChild variant="outline" size="sm" className="flex-1">
                <Link to={`/my-bookings/${encodeURIComponent(b.bookingId)}`}>View details</Link>
              </Button>
              {b.canRequestCancellation && (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  className="flex-1"
                  onClick={() => onRequestCancellation(b)}
                >
                  Request Cancellation
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
