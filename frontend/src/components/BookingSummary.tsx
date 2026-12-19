import { Loader2 } from 'lucide-react';
import { formatDateMedium, formatSessionRange, formatVnd } from '@/lib/format';
import type { BookingQuote } from '@/types/contracts';

interface BookingSummaryProps {
  title?: string;
  quote: BookingQuote | null;
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  footer?: React.ReactNode;
}

export function BookingSummary({
  title = 'Your selection',
  quote,
  loading = false,
  error = null,
  emptyMessage = 'Select one or more consecutive hours on the same court to see live pricing.',
  footer,
}: BookingSummaryProps) {
  return (
    <div className="rc-card p-6">
      <h2 className="border-b border-[#DCE4DF] pb-4 text-[20px] font-bold text-[#142E29]">
        {title}
      </h2>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-[14px] text-[#5C706A]">
          <Loader2 className="h-4 w-4 animate-spin text-[#00694E]" />
          Calculating live quote...
        </div>
      ) : error ? (
        <div className="mt-4 rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] p-4 text-[14px] text-[#991B1B]">
          {error}
        </div>
      ) : !quote ? (
        <p className="py-8 text-[14px] text-[#5C706A]">{emptyMessage}</p>
      ) : (
        <div className="mt-4 space-y-3 text-[15px]">
          <div className="flex items-center justify-between">
            <span className="text-[#5C706A]">Court</span>
            <span className="font-bold text-[#142E29]">{quote.courtName}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#5C706A]">Date</span>
            <span className="font-bold text-[#142E29]">{formatDateMedium(quote.date)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#5C706A]">Time</span>
            <span className="font-bold text-[#142E29] tabular-nums">
              {formatSessionRange(quote.startDateTime, quote.endDateTime)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#5C706A]">Duration</span>
            <span className="font-bold text-[#142E29]">{quote.durationHours} h</span>
          </div>

          <div className="border-t border-[#DCE4DF] pt-3 space-y-2">
            {quote.items.map((item) => (
              <div
                key={`${item.startTime}-${item.endTime}`}
                className="flex items-center justify-between text-[14px]"
              >
                <span className="text-[#5C706A] tabular-nums">
                  {item.startTime} – {item.endTime}
                </span>
                <span className="font-bold text-[#142E29] tabular-nums">
                  {formatVnd(item.hourlyRate)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-[#DCE4DF] pt-3.5">
            <div className="flex items-baseline justify-between">
              <span className="text-[15px] text-[#5C706A]">Total</span>
              <span className="text-[22px] font-bold text-[#142E29] tabular-nums">
                {formatVnd(quote.quotedPrice)}
              </span>
            </div>
            <p className="mt-1.5 text-[13px] text-[#5C706A]">
              Pay at reception · Cash or bank transfer
            </p>
          </div>
        </div>
      )}

      {footer && <div className="mt-5 flex flex-col gap-2.5">{footer}</div>}
    </div>
  );
}
