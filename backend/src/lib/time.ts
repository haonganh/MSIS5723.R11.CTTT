import { AppError } from './AppError.js';
import type { CancellationCategory, DayType } from '../types/domain.js';

export const VN_TIMEZONE = 'Asia/Ho_Chi_Minh';
export const VN_OFFSET_HOURS = 7;
export const VN_OFFSET_MS = VN_OFFSET_HOURS * 60 * 60 * 1000;
export const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function truncateToSeconds(instant: Date): Date {
  return new Date(Math.floor(instant.getTime() / 1000) * 1000);
}

export function nowVN(): Date {
  return truncateToSeconds(new Date());
}

/**
 * Converts a real JS Date instant to a wall-clock Date whose UTC getters
 * match Asia/Ho_Chi_Minh local time. Intended for mssql sql.DateTime with useUTC:true.
 */
export function toSqlDateTimeVN(instant: Date): Date {
  const truncated = truncateToSeconds(instant);
  return new Date(truncated.getTime() + VN_OFFSET_MS);
}

/**
 * Converts a wall-clock Date returned by mssql (useUTC:true) into a real JS Date instant.
 */
export function fromSqlDateTimeVN(sqlDate: Date): Date {
  return truncateToSeconds(new Date(sqlDate.getTime() - VN_OFFSET_MS));
}

export function formatIsoVN(instant: Date): string {
  const wall = toSqlDateTimeVN(instant);
  const y = wall.getUTCFullYear();
  const m = pad2(wall.getUTCMonth() + 1);
  const d = pad2(wall.getUTCDate());
  const hh = pad2(wall.getUTCHours());
  const mm = pad2(wall.getUTCMinutes());
  const ss = pad2(wall.getUTCSeconds());
  return `${y}-${m}-${d}T${hh}:${mm}:${ss}+07:00`;
}

export function sqlDateTimeToIsoVN(sqlDate: Date): string {
  return formatIsoVN(fromSqlDateTimeVN(sqlDate));
}

export function parseDateStringVN(dateStr: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) {
    throw new AppError(400, 'INVALID_DATE', 'Date must use YYYY-MM-DD format.');
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new AppError(400, 'INVALID_DATE', 'Calendar date is invalid.');
  }
  return { year, month, day };
}

export function parseIsoVN(iso: string): Date {
  const trimmed = iso.trim();
  const match =
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.exec(
      trimmed
    );
  if (!match) {
    throw new AppError(
      400,
      'INVALID_DATETIME',
      'Datetime must be an ISO-8601 string with an explicit timezone offset (e.g. +07:00).'
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] ? Number(match[6]) : 0;
  const tz = match[7]!;

  // Validate calendar date and wall clock
  parseDateStringVN(`${match[1]}-${match[2]}-${match[3]}`);
  if (hour > 23 || minute > 59 || second > 59) {
    throw new AppError(400, 'INVALID_DATETIME', 'Time component is out of range.');
  }

  let offsetMinutes = 0;
  if (tz !== 'Z') {
    const sign = tz.startsWith('-') ? -1 : 1;
    const tzH = Number(tz.slice(1, 3));
    const tzM = Number(tz.slice(4, 6));
    if (tzH > 14 || tzM > 59) {
      throw new AppError(400, 'INVALID_DATETIME', 'Timezone offset is invalid.');
    }
    offsetMinutes = sign * (tzH * 60 + tzM);
  }

  const utcMs = Date.UTC(year, month - 1, day, hour, minute, second) - offsetMinutes * 60 * 1000;
  return truncateToSeconds(new Date(utcMs));
}

export function getDateStringVN(instant: Date): string {
  const wall = toSqlDateTimeVN(instant);
  return `${wall.getUTCFullYear()}-${pad2(wall.getUTCMonth() + 1)}-${pad2(wall.getUTCDate())}`;
}

export function getTimePartsVN(instant: Date): {
  hour: number;
  minute: number;
  second: number;
  timeStr: string;
} {
  const wall = toSqlDateTimeVN(instant);
  const hour = wall.getUTCHours();
  const minute = wall.getUTCMinutes();
  const second = wall.getUTCSeconds();
  return {
    hour,
    minute,
    second,
    timeStr: `${pad2(hour)}:${pad2(minute)}`,
  };
}

export function isWholeHourVN(instant: Date): boolean {
  const { minute, second } = getTimePartsVN(instant);
  return minute === 0 && second === 0;
}

export function getDayTypeVN(dateStr: string): DayType {
  const { year, month, day } = parseDateStringVN(dateStr);
  const dow = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return dow === 0 || dow === 6 ? 'Weekend' : 'Weekday';
}

export function addDaysVN(dateStr: string, deltaDays: number): string {
  const { year, month, day } = parseDateStringVN(dateStr);
  const next = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return `${next.getUTCFullYear()}-${pad2(next.getUTCMonth() + 1)}-${pad2(next.getUTCDate())}`;
}

export function buildSlotDateTimeVN(dateStr: string, hour: number, minute = 0): Date {
  const { year, month, day } = parseDateStringVN(dateStr);
  if (!Number.isInteger(hour) || hour < 0 || hour > 24 || !Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new AppError(400, 'INVALID_TIME', 'Hour or minute is out of range.');
  }
  const utcMs = Date.UTC(year, month - 1, day, hour, minute, 0) - VN_OFFSET_MS;
  return truncateToSeconds(new Date(utcMs));
}

export function getDayRangeVN(dateStr: string): {
  startInstant: Date;
  endExclusiveInstant: Date;
  startSql: Date;
  endExclusiveSql: Date;
} {
  const startInstant = buildSlotDateTimeVN(dateStr, 0, 0);
  const nextDay = addDaysVN(dateStr, 1);
  const endExclusiveInstant = buildSlotDateTimeVN(nextDay, 0, 0);
  return {
    startInstant,
    endExclusiveInstant,
    startSql: toSqlDateTimeVN(startInstant),
    endExclusiveSql: toSqlDateTimeVN(endExclusiveInstant),
  };
}

export function parseTimeToMinutes(timeStr: string): number {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeStr.trim());
  if (!match) {
    throw new AppError(400, 'INVALID_TIME', 'Time must use HH:mm format.');
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = match[3] ? Number(match[3]) : 0;
  if (hour > 23 || minute > 59 || second > 59) {
    throw new AppError(400, 'INVALID_TIME', 'Time must be between 00:00 and 23:59.');
  }
  return hour * 60 + minute;
}

export function normalizeTimeHHmm(timeStr: string): string {
  const mins = parseTimeToMinutes(timeStr);
  return `${pad2(Math.floor(mins / 60))}:${pad2(mins % 60)}`;
}

export function formatSqlTime(val: Date | string): string {
  if (typeof val === 'string') {
    return normalizeTimeHHmm(val.slice(0, 5));
  }
  return `${pad2(val.getUTCHours())}:${pad2(val.getUTCMinutes())}`;
}

export function formatSqlDate(val: Date | string): string {
  if (typeof val === 'string') {
    const trimmed = val.slice(0, 10);
    parseDateStringVN(trimmed);
    return trimmed;
  }
  return `${val.getUTCFullYear()}-${pad2(val.getUTCMonth() + 1)}-${pad2(val.getUTCDate())}`;
}

/**
 * Free if submittedAt <= startDateTime - 4 hours, Late otherwise.
 * Matches SQL CHECK constraint: submittedAt <= DATEADD(HOUR, -4, startDateTime).
 */
export function classifyCancellation(
  submittedAt: Date,
  startDateTime: Date
): CancellationCategory {
  const subMs = truncateToSeconds(submittedAt).getTime();
  const startMs = truncateToSeconds(startDateTime).getTime();
  return subMs <= startMs - FOUR_HOURS_MS ? 'Free' : 'Late';
}
