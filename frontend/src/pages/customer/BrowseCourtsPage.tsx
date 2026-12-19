import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Hero } from '@/components/Hero';
import { CourtGrid, type SelectedSlotRange } from '@/components/CourtGrid';
import { BookingSummary } from '@/components/BookingSummary';
import { ErrorState, InlineAlert, LoadingState } from '@/components/AsyncState';
import { Button } from '@/components/ui/button';
import { getCourtAvailabilityApi } from '@/api/courts.api';
import { quoteBookingApi } from '@/api/bookings.api';
import { toApiError } from '@/api/http';
import { useAuth } from '@/auth/useAuth';
import { clearBookingDraft, loadBookingDraft, saveBookingDraft } from '@/lib/bookingDraft';
import { getTodayVnDateString } from '@/lib/format';
import type {
  AvailabilityResponse,
  AvailabilitySlot,
  BookingQuote,
} from '@/types/contracts';

function buildIsoForHour(dateStr: string, hour: number): string {
  return `${dateStr}T${String(hour).padStart(2, '0')}:00:00+07:00`;
}

function parseHourFromIso(iso: string): number | null {
  const m = /T(\d{2}):00/.exec(iso);
  return m ? Number(m[1]) : null;
}

export function BrowseCourtsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const initialDraft = loadBookingDraft();
  const [selectedDate, setSelectedDate] = useState<string>(
    initialDraft?.date ?? getTodayVnDateString()
  );
  const [showEarlierHours, setShowEarlierHours] = useState<boolean>(() => {
    const startH = initialDraft ? parseHourFromIso(initialDraft.startDateTime) : null;
    return startH !== null && startH < 15;
  });

  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [loadingGrid, setLoadingGrid] = useState(true);
  const [gridError, setGridError] = useState<string | null>(null);

  const [selection, setSelection] = useState<SelectedSlotRange | null>(() => {
    if (!initialDraft) return null;
    const sh = parseHourFromIso(initialDraft.startDateTime);
    const eh = parseHourFromIso(initialDraft.endDateTime);
    if (sh !== null && eh !== null && eh > sh) {
      return { courtCode: initialDraft.courtCode, startHour: sh, endHour: eh };
    }
    return null;
  });

  const [quote, setQuote] = useState<BookingQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [roleNotice, setRoleNotice] = useState<string | null>(null);

  const loadAvailability = useCallback(async (date: string) => {
    setLoadingGrid(true);
    setGridError(null);
    try {
      const data = await getCourtAvailabilityApi(date);
      setAvailability(data);
    } catch (err) {
      setGridError(toApiError(err).message);
    } finally {
      setLoadingGrid(false);
    }
  }, []);

  useEffect(() => {
    void loadAvailability(selectedDate);
    const onFocus = () => void loadAvailability(selectedDate);
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [selectedDate, loadAvailability]);

  // Fetch live server quote whenever selection changes
  useEffect(() => {
    if (!selection) {
      setQuote(null);
      setQuoteError(null);
      return;
    }

    let cancelled = false;
    setQuoteLoading(true);
    setQuoteError(null);

    const startDateTime = buildIsoForHour(selectedDate, selection.startHour);
    const endDateTime = buildIsoForHour(selectedDate, selection.endHour);

    quoteBookingApi({
      courtCode: selection.courtCode,
      startDateTime,
      endDateTime,
    })
      .then((res) => {
        if (!cancelled) setQuote(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setQuote(null);
          setQuoteError(toApiError(err).message);
        }
      })
      .finally(() => {
        if (!cancelled) setQuoteLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selection, selectedDate]);

  function handleDateChange(nextDate: string) {
    if (!nextDate) return;
    setSelectedDate(nextDate);
    setSelection(null);
    setQuote(null);
    setQuoteError(null);
    clearBookingDraft();
  }

  function handleSelectSlot(courtCode: string, slot: AvailabilitySlot) {
    setRoleNotice(null);
    const h = slot.startHour;
    setSelection((prev) => {
      if (!prev || prev.courtCode !== courtCode) {
        return { courtCode, startHour: h, endHour: h + 1 };
      }

      // Deselect edge slot
      if (h === prev.startHour && prev.endHour - prev.startHour === 1) {
        clearBookingDraft();
        return null;
      }
      if (h === prev.startHour) {
        return { courtCode, startHour: h + 1, endHour: prev.endHour };
      }
      if (h === prev.endHour - 1) {
        return { courtCode, startHour: prev.startHour, endHour: h };
      }

      // Extend adjacent slot
      if (h === prev.startHour - 1) {
        return { courtCode, startHour: h, endHour: prev.endHour };
      }
      if (h === prev.endHour) {
        return { courtCode, startHour: prev.startHour, endHour: h + 1 };
      }

      // Try continuous bridge on same court if all intermediate slots are available
      const courtRow = availability?.courts.find((c) => c.courtCode === courtCode);
      const minH = Math.min(h, prev.startHour);
      const maxH = Math.max(h + 1, prev.endHour);
      if (courtRow) {
        const allOpen = Array.from({ length: maxH - minH }, (_, i) => minH + i).every((hour) => {
          const s = courtRow.slots.find((item) => item.startHour === hour);
          return s?.status === 'available' && s.hourlyRate !== null;
        });
        if (allOpen) {
          return { courtCode, startHour: minH, endHour: maxH };
        }
      }

      // Otherwise start fresh 1-hour selection on clicked slot
      return { courtCode, startHour: h, endHour: h + 1 };
    });
  }

  function handleProceedToReview() {
    if (!selection || !quote) return;

    if (user && user.role !== 'Customer') {
      setRoleNotice('Reservations can only be placed by Customer accounts.');
      return;
    }

    saveBookingDraft({
      date: selectedDate,
      courtCode: selection.courtCode,
      startDateTime: quote.startDateTime,
      endDateTime: quote.endDateTime,
    });

    if (!user) {
      navigate('/login', { state: { from: '/booking/review' } });
      return;
    }

    navigate('/booking/review');
  }

  return (
    <div className="space-y-6">
      <Hero
        compact
        eyebrow=""
        titleLine1="Find a court"
        titleLine2=""
        subtitle="Pick consecutive hours on the same court."
        ctaLabel=""
        ctaTo="/courts"
      />

      {roleNotice && <InlineAlert variant="info" message={roleNotice} />}

      {loadingGrid ? (
        <LoadingState message="Loading court schedule..." />
      ) : gridError ? (
        <ErrorState message={gridError} onRetry={() => void loadAvailability(selectedDate)} />
      ) : availability ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <CourtGrid
            availability={availability}
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
            showEarlierHours={showEarlierHours}
            onToggleHours={() => setShowEarlierHours((prev) => !prev)}
            selection={selection}
            onSelectSlot={handleSelectSlot}
          />

          <BookingSummary
            title="Your selection"
            quote={quote}
            loading={quoteLoading}
            error={quoteError}
            footer={
              <Button
                type="button"
                className="w-full h-[46px]"
                disabled={!quote || quoteLoading || Boolean(quoteError)}
                onClick={handleProceedToReview}
              >
                Review booking →
              </Button>
            }
          />
        </div>
      ) : null}
    </div>
  );
}

