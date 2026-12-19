import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookingSummary } from '@/components/BookingSummary';
import { EmptyState, InlineAlert } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { createBookingApi, quoteBookingApi } from '@/api/bookings.api';
import { toApiError } from '@/api/http';
import { clearBookingDraft, loadBookingDraft } from '@/lib/bookingDraft';
import type { BookingQuote } from '@/types/contracts';

export function ReviewBookingPage() {
  const navigate = useNavigate();
  const [draft] = useState(() => loadBookingDraft());
  const [quote, setQuote] = useState<BookingQuote | null>(null);
  const [loading, setLoading] = useState(Boolean(draft));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [priceChangedMessage, setPriceChangedMessage] = useState<string | null>(null);
  const [slotLost, setSlotLost] = useState(false);

  const loadQuote = useCallback(async () => {
    if (!draft) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setPriceChangedMessage(null);
    setSlotLost(false);
    try {
      const q = await quoteBookingApi({
        courtCode: draft.courtCode,
        startDateTime: draft.startDateTime,
        endDateTime: draft.endDateTime,
      });
      setQuote(q);
    } catch (err) {
      const apiErr = toApiError(err);
      setQuote(null);
      setError(apiErr.message);
      if (
        apiErr.code === 'SLOT_UNAVAILABLE' ||
        apiErr.code === 'COURT_UNAVAILABLE' ||
        apiErr.code === 'PAST_SLOT'
      ) {
        setSlotLost(true);
        clearBookingDraft();
      }
    } finally {
      setLoading(false);
    }
  }, [draft]);

  useEffect(() => {
    void loadQuote();
  }, [loadQuote]);

  async function handleConfirm() {
    if (!quote || submitting) return;
    setSubmitting(true);
    setError(null);
    setPriceChangedMessage(null);
    try {
      const created = await createBookingApi({
        courtCode: quote.courtCode,
        startDateTime: quote.startDateTime,
        endDateTime: quote.endDateTime,
        expectedPrice: quote.quotedPrice,
      });
      clearBookingDraft();
      navigate('/my-bookings', {
        replace: true,
        state: {
          bookingCreatedMessage: `Booking ${created.bookingId} has been created (Pending confirmation).`,
        },
      });
    } catch (err) {
      const apiErr = toApiError(err);
      if (apiErr.code === 'PRICE_CHANGED' && apiErr.details?.newQuote) {
        setQuote(apiErr.details.newQuote as BookingQuote);
        setPriceChangedMessage(
          'Rental prices changed while you were reviewing. Check the updated total below before confirming again.'
        );
      } else if (
        apiErr.code === 'SLOT_UNAVAILABLE' ||
        apiErr.code === 'COURT_UNAVAILABLE' ||
        apiErr.code === 'PAST_SLOT'
      ) {
        setQuote(null);
        setSlotLost(true);
        clearBookingDraft();
        setError(apiErr.message);
      } else {
        setError(apiErr.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (!draft) {
    return (
      <div className="mx-auto max-w-[540px] py-8">
        <EmptyState
          title="No court selection to review"
          description="Choose a court and time slot first before confirming a reservation."
          action={
            <Button asChild>
              <Link to="/courts">Browse courts</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[560px] py-4">
      <h1 className="text-[32px] font-bold text-[#142E29]">Review your booking</h1>
      <p className="mt-1 text-[15px] text-[#5C706A]">
        Check the date, time and price before confirming.
      </p>

      {priceChangedMessage && (
        <div className="mt-4">
          <InlineAlert variant="info" message={priceChangedMessage} />
        </div>
      )}

      {error && (
        <div className="mt-4">
          <InlineAlert variant="error" message={error} />
        </div>
      )}

      <div className="mt-5">
        <BookingSummary
          title="Booking details"
          quote={quote}
          loading={loading}
          error={null}
          emptyMessage={
            slotLost
              ? 'This time slot is no longer available. Return to Browse courts to reload live availability and pick another slot.'
              : undefined
          }
          footer={
            slotLost ? (
              <Button asChild className="w-full h-[46px]">
                <Link to="/courts">Reload court schedule</Link>
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  className="w-full h-[46px]"
                  disabled={submitting || loading || !quote}
                  onClick={() => void handleConfirm()}
                >
                  {submitting ? 'Confirming booking...' : 'Confirm booking'}
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="w-full h-[46px]"
                >
                  <Link to="/courts">Edit selection</Link>
                </Button>
              </>
            )
          }
        />
      </div>
    </div>
  );
}

