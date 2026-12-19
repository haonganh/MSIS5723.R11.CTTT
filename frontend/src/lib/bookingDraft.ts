const DRAFT_KEY = 'rc_booking_draft_v1';

export interface BookingDraft {
  date: string;
  courtCode: string;
  startDateTime: string;
  endDateTime: string;
}

export function saveBookingDraft(draft: BookingDraft): void {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // sessionStorage may be unavailable in restricted contexts
  }
}

export function loadBookingDraft(): BookingDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BookingDraft>;
    if (
      typeof parsed.date === 'string' &&
      typeof parsed.courtCode === 'string' &&
      typeof parsed.startDateTime === 'string' &&
      typeof parsed.endDateTime === 'string'
    ) {
      return {
        date: parsed.date,
        courtCode: parsed.courtCode,
        startDateTime: parsed.startDateTime,
        endDateTime: parsed.endDateTime,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearBookingDraft(): void {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

