const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function formatVnd(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '—';
  }
  return `${Math.round(amount).toLocaleString('en-US')} ₫`;
}

export function formatShortRate(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '—';
  }
  if (amount >= 1000 && amount % 1000 === 0) {
    return `${amount / 1000}k`;
  }
  return `${Math.round(amount).toLocaleString('en-US')}`;
}

/**
 * Extracts VN wall-clock date/time parts directly from a +07:00 ISO string
 * so browser timezone differences never shift displayed court times.
 */
function parseIsoParts(iso: string): {
  year: number;
  month: number;
  day: number;
  hh: string;
  mm: string;
} | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso);
  if (!m) return null;
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
    hh: m[4] ?? '00',
    mm: m[5] ?? '00',
  };
}

export function formatDateMedium(dateOrIso: string): string {
  const p = parseIsoParts(dateOrIso);
  if (!p) return dateOrIso;
  const dayStr = String(p.day).padStart(2, '0');
  return `${dayStr} ${MONTHS_SHORT[p.month - 1]} ${p.year}`;
}

export function formatDateShort(dateOrIso: string): string {
  const p = parseIsoParts(dateOrIso);
  if (!p) return dateOrIso;
  return `${String(p.day).padStart(2, '0')} ${MONTHS_SHORT[p.month - 1]}`;
}

export function formatDateFullWeekday(dateStr: string): string {
  const p = parseIsoParts(dateStr);
  if (!p) return dateStr;
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day));
  const weekday = DAYS_LONG[d.getUTCDay()] ?? '';
  return `${weekday}, ${p.day} ${MONTHS_LONG[p.month - 1]} ${p.year}`;
}

export function formatTime24(iso: string): string {
  const p = parseIsoParts(iso);
  if (!p) return iso;
  return `${p.hh}:${p.mm}`;
}

export function formatSessionRange(startIso: string, endIso: string): string {
  return `${formatTime24(startIso)} – ${formatTime24(endIso)}`;
}

export function formatDateTimeCompact(iso: string | null): string {
  if (!iso) return '—';
  return `${formatDateShort(iso)} · ${formatTime24(iso)}`;
}

export function formatDateTimeFull(iso: string | null): string {
  if (!iso) return '—';
  return `${formatDateMedium(iso)} · ${formatTime24(iso)}`;
}

export function getTodayVnDateString(): string {
  const now = new Date();
  const vnMs = now.getTime() + 7 * 60 * 60 * 1000;
  const d = new Date(vnMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatCourtShortCode(courtCode: string): string {
  return courtCode.replace(/^C/i, '');
}

