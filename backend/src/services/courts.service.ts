import { getPool, withTransaction } from '../config/db.js';
import { AppError } from '../lib/AppError.js';
import {
  buildSlotDateTimeVN,
  formatIsoVN,
  getDateStringVN,
  getDayRangeVN,
  getDayTypeVN,
  getTimePartsVN,
  normalizeTimeHHmm,
  nowVN,
  parseDateStringVN,
  parseTimeToMinutes,
} from '../lib/time.js';
import {
  findActiveBookingsOnDateRange,
  listUnresolvedBookingsForCourt,
} from '../repositories/bookings.repository.js';
import {
  findCourtByCode,
  insertCourt,
  listAllCourts,
  updateCourtInfo,
  updateCourtStatus,
} from '../repositories/courts.repository.js';
import { listAllPriceRules } from '../repositories/prices.repository.js';
import { hashVersion } from './accounts.service.js';
import { resolveHourlyPriceRule } from './pricing.service.js';
import type { BookingRow, CourtRow, CourtStatus, ManagerReviewResult } from '../types/domain.js';

export function computeCourtVersion(court: CourtRow): string {
  return hashVersion([
    court.courtCode,
    court.name,
    court.openingTime,
    court.closingTime,
    court.status,
  ]);
}

export async function getHomeSummary() {
  const pool = getPool();
  const [courts, rules] = await Promise.all([listAllCourts(pool), listAllPriceRules(pool)]);
  const activeCourts = courts.filter((c) => c.status === 'Active');

  const today = getDateStringVN(nowVN());
  let minOpenMin = 24 * 60;
  let maxCloseMin = 0;

  for (const c of activeCourts) {
    const o = parseTimeToMinutes(c.openingTime);
    const cl = parseTimeToMinutes(c.closingTime);
    if (o < minOpenMin) minOpenMin = o;
    if (cl > maxCloseMin) maxCloseMin = cl;
  }

  const openingHoursLabel =
    activeCourts.length > 0
      ? `${String(Math.floor(minOpenMin / 60)).padStart(2, '0')}:${String(minOpenMin % 60).padStart(2, '0')} – ${String(Math.floor(maxCloseMin / 60)).padStart(2, '0')}:${String(maxCloseMin % 60).padStart(2, '0')}`
      : '06:00 – 22:00';

  const scanStartHour = activeCourts.length > 0 ? Math.floor(minOpenMin / 60) : 6;
  const scanEndHour = activeCourts.length > 0 ? Math.ceil(maxCloseMin / 60) : 22;

  let weekdayMinRate: number | null = null;
  let weekendMinRate: number | null = null;

  for (let h = scanStartHour; h < scanEndHour; h++) {
    const wd = resolveHourlyPriceRule(rules, 'Weekday', today, h, h + 1);
    if (wd.ok && (weekdayMinRate === null || wd.rule.hourlyRate < weekdayMinRate)) {
      weekdayMinRate = wd.rule.hourlyRate;
    }
    const we = resolveHourlyPriceRule(rules, 'Weekend', today, h, h + 1);
    if (we.ok && (weekendMinRate === null || we.rule.hourlyRate < weekendMinRate)) {
      weekendMinRate = we.rule.hourlyRate;
    }
  }

  return {
    courtsOpen: activeCourts.length,
    totalCourts: courts.length,
    weekdayMinRate,
    weekendMinRate,
    openingHoursLabel,
    paymentLabel: 'At reception',
  };
}

export async function getCourtAvailability(dateParam?: string) {
  const now = nowVN();
  const dateStr = dateParam?.trim() || getDateStringVN(now);
  parseDateStringVN(dateStr);

  const dayType = getDayTypeVN(dateStr);
  const { startInstant, endExclusiveInstant } = getDayRangeVN(dateStr);

  const pool = getPool();
  const [courts, rules, activeBookings] = await Promise.all([
    listAllCourts(pool),
    listAllPriceRules(pool),
    findActiveBookingsOnDateRange(pool, startInstant, endExclusiveInstant),
  ]);

  let minHour = 6;
  let maxHour = 22;
  for (const c of courts) {
    const oh = Math.floor(parseTimeToMinutes(c.openingTime) / 60);
    const ch = Math.ceil(parseTimeToMinutes(c.closingTime) / 60);
    if (oh < minHour) minHour = oh;
    if (ch > maxHour) maxHour = ch;
  }

  const hours: number[] = [];
  for (let h = minHour; h < maxHour; h++) {
    hours.push(h);
  }

  const courtGrids = courts.map((court) => {
    const openMin = parseTimeToMinutes(court.openingTime);
    const closeMin = parseTimeToMinutes(court.closingTime);
    const courtBookings = activeBookings.filter((b) => b.courtCode === court.courtCode);

    const slots = hours.map((h) => {
      const slotStart = buildSlotDateTimeVN(dateStr, h);
      const slotEnd = buildSlotDateTimeVN(dateStr, h + 1);
      const base = {
        startHour: h,
        endHour: h + 1,
        startDateTime: formatIsoVN(slotStart),
        endDateTime: formatIsoVN(slotEnd),
      };

      if (court.status === 'Under Maintenance') {
        return { ...base, status: 'maintenance' as const, hourlyRate: null, reason: 'Under maintenance' };
      }

      if (h * 60 < openMin || (h + 1) * 60 > closeMin) {
        return { ...base, status: 'closed' as const, hourlyRate: null, reason: 'Outside opening hours' };
      }

      if (slotStart.getTime() <= now.getTime()) {
        return { ...base, status: 'past' as const, hourlyRate: null, reason: 'Past time slot' };
      }

      const isBusy = courtBookings.some(
        (b) => b.startDateTime.getTime() < slotEnd.getTime() && b.endDateTime.getTime() > slotStart.getTime()
      );
      if (isBusy) {
        return { ...base, status: 'busy' as const, hourlyRate: null, reason: 'Already reserved' };
      }

      const price = resolveHourlyPriceRule(rules, dayType, dateStr, h, h + 1);
      if (!price.ok) {
        return {
          ...base,
          status: 'unavailable' as const,
          hourlyRate: null,
          reason:
            price.reason === 'CONFLICTING_PRICE'
              ? 'Conflicting price rule'
              : 'No price rule configured',
        };
      }

      return {
        ...base,
        status: 'available' as const,
        hourlyRate: price.rule.hourlyRate,
      };
    });

    return {
      courtCode: court.courtCode,
      name: court.name,
      openingTime: court.openingTime,
      closingTime: court.closingTime,
      status: court.status,
      slots,
    };
  });

  return {
    date: dateStr,
    dayType,
    serverNow: formatIsoVN(now),
    minHour,
    maxHour,
    hours,
    courts: courtGrids,
  };
}

function validateCourtFields(
  input: { courtCode?: unknown; name?: unknown; openingTime?: unknown; closingTime?: unknown },
  requireCode: boolean
): { courtCode?: string; name: string; openingTime: string; closingTime: string } {
  const fieldErrors: Record<string, string> = {};

  let courtCode: string | undefined;
  if (requireCode) {
    const rawCode = typeof input.courtCode === 'string' ? input.courtCode.trim().toUpperCase() : '';
    if (!rawCode) {
      fieldErrors.courtCode = 'Court code is required.';
    } else if (rawCode.length < 2 || rawCode.length > 20) {
      fieldErrors.courtCode = 'Court code must be between 2 and 20 characters.';
    } else if (!/^[A-Z0-9_-]+$/.test(rawCode)) {
      fieldErrors.courtCode = 'Court code may only contain uppercase letters, numbers, hyphens, and underscores.';
    } else {
      courtCode = rawCode;
    }
  }

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) {
    fieldErrors.name = 'Court name is required.';
  } else if (name.length > 100) {
    fieldErrors.name = 'Court name must be at most 100 characters.';
  }

  let openingTime = '';
  let closingTime = '';
  let openMin = -1;
  let closeMin = -1;

  if (typeof input.openingTime !== 'string' || !input.openingTime.trim()) {
    fieldErrors.openingTime = 'Opening time is required.';
  } else {
    try {
      openingTime = normalizeTimeHHmm(input.openingTime);
      openMin = parseTimeToMinutes(openingTime);
    } catch {
      fieldErrors.openingTime = 'Use HH:mm format (00:00–23:59).';
    }
  }

  if (typeof input.closingTime !== 'string' || !input.closingTime.trim()) {
    fieldErrors.closingTime = 'Closing time is required.';
  } else {
    try {
      closingTime = normalizeTimeHHmm(input.closingTime);
      closeMin = parseTimeToMinutes(closingTime);
    } catch {
      fieldErrors.closingTime = 'Use HH:mm format (00:00–23:59).';
    }
  }

  if (openMin >= 0 && closeMin >= 0 && openMin >= closeMin) {
    fieldErrors.closingTime = 'Closing time must be after opening time.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please fix the highlighted fields.', {
      fieldErrors,
    });
  }

  return { courtCode, name, openingTime, closingTime };
}

function findBookingsOutsideHours(
  bookings: BookingRow[],
  newOpeningTime: string,
  newClosingTime: string
): BookingRow[] {
  const newOpenMin = parseTimeToMinutes(newOpeningTime);
  const newCloseMin = parseTimeToMinutes(newClosingTime);

  return bookings.filter((b) => {
    const startParts = getTimePartsVN(b.startDateTime);
    const endParts = getTimePartsVN(b.endDateTime);
    const bStartMin = startParts.hour * 60 + startParts.minute;
    const bEndMin =
      getDateStringVN(b.endDateTime) !== getDateStringVN(b.startDateTime)
        ? 24 * 60
        : endParts.hour * 60 + endParts.minute;
    return bStartMin < newOpenMin || bEndMin > newCloseMin;
  });
}

function formatAffectedBookingSummary(bookings: BookingRow[]) {
  return bookings.map((b) => ({
    bookingId: b.bookingId,
    status: b.status,
    startDateTime: formatIsoVN(b.startDateTime),
    endDateTime: formatIsoVN(b.endDateTime),
  }));
}

export async function getAllCourtsForManager(): Promise<CourtRow[]> {
  return listAllCourts(getPool());
}

export async function getCourtDetailsForManager(courtCode: string): Promise<CourtRow> {
  const court = await findCourtByCode(getPool(), courtCode);
  if (!court) {
    throw new AppError(404, 'COURT_NOT_FOUND', 'Court not found.');
  }
  return court;
}

export async function createCourt(input: {
  courtCode?: unknown;
  name?: unknown;
  openingTime?: unknown;
  closingTime?: unknown;
}): Promise<CourtRow> {
  const valid = validateCourtFields(input, true);

  return withTransaction(async (tx) => {
    const existing = await findCourtByCode(tx, valid.courtCode!, true);
    if (existing) {
      throw new AppError(409, 'COURT_CODE_EXISTS', 'A court with this code already exists.', {
        fieldErrors: { courtCode: 'This court code is already in use.' },
      });
    }

    return insertCourt(tx, {
      courtCode: valid.courtCode!,
      name: valid.name,
      openingTime: valid.openingTime,
      closingTime: valid.closingTime,
      status: 'Active',
    });
  });
}

export async function reviewCourtEdit(
  courtCode: string,
  input: { name?: unknown; openingTime?: unknown; closingTime?: unknown }
): Promise<ManagerReviewResult> {
  const pool = getPool();
  const existing = await findCourtByCode(pool, courtCode);
  if (!existing) {
    throw new AppError(404, 'COURT_NOT_FOUND', 'Court not found.');
  }

  const valid = validateCourtFields(input, false);
  const unresolved = await listUnresolvedBookingsForCourt(pool, courtCode);
  const affected = findBookingsOutsideHours(unresolved, valid.openingTime, valid.closingTime);
  if (affected.length > 0) {
    throw new AppError(
      409,
      'COURT_HOURS_CONFLICT',
      `Cannot narrow opening hours: ${affected.length} pending or confirmed booking(s) fall outside ${valid.openingTime} – ${valid.closingTime}.`,
      { details: { affectedBookings: formatAffectedBookingSummary(affected) } }
    );
  }

  const changes = [
    { field: 'name', label: 'Court name', before: existing.name, after: valid.name },
    {
      field: 'openingHours',
      label: 'Opening hours',
      before: `${existing.openingTime} – ${existing.closingTime}`,
      after: `${valid.openingTime} – ${valid.closingTime}`,
    },
  ];

  if (!changes.some((c) => c.before !== c.after)) {
    throw new AppError(400, 'NO_CHANGES', 'No court fields were modified.');
  }

  return {
    type: 'courtEdit',
    targetId: existing.courtCode,
    title: `Review changes for ${existing.courtCode}`,
    description: 'Updated opening hours will immediately reflect on the public schedule.',
    changes,
    version: computeCourtVersion(existing),
    payload: {
      name: valid.name,
      openingTime: valid.openingTime,
      closingTime: valid.closingTime,
    },
  };
}

export async function updateCourt(
  courtCode: string,
  input: { name?: unknown; openingTime?: unknown; closingTime?: unknown; version?: unknown }
): Promise<CourtRow> {
  const version = typeof input.version === 'string' ? input.version.trim() : '';
  if (!version) {
    throw new AppError(400, 'VERSION_REQUIRED', 'Please review changes before confirming.');
  }

  const valid = validateCourtFields(input, false);

  return withTransaction(async (tx) => {
    const existing = await findCourtByCode(tx, courtCode, true);
    if (!existing) {
      throw new AppError(404, 'COURT_NOT_FOUND', 'Court not found.');
    }

    if (computeCourtVersion(existing) !== version) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Court details changed since you reviewed them. Please review again.'
      );
    }

    const unresolved = await listUnresolvedBookingsForCourt(tx, courtCode);
    const affected = findBookingsOutsideHours(unresolved, valid.openingTime, valid.closingTime);
    if (affected.length > 0) {
      throw new AppError(
        409,
        'COURT_HOURS_CONFLICT',
        `Cannot narrow opening hours: ${affected.length} pending or confirmed booking(s) fall outside ${valid.openingTime} – ${valid.closingTime}.`,
        { details: { affectedBookings: formatAffectedBookingSummary(affected) } }
      );
    }

    const rows = await updateCourtInfo(tx, courtCode, {
      name: valid.name,
      openingTime: valid.openingTime,
      closingTime: valid.closingTime,
    });
    if (rows !== 1) {
      throw new AppError(409, 'UPDATE_CONFLICT', 'Could not update court.');
    }

    return {
      ...existing,
      name: valid.name,
      openingTime: valid.openingTime,
      closingTime: valid.closingTime,
    };
  });
}

export async function reviewCourtStatusChange(
  courtCode: string,
  targetStatus: unknown
): Promise<ManagerReviewResult> {
  if (targetStatus !== 'Active' && targetStatus !== 'Under Maintenance') {
    throw new AppError(400, 'INVALID_STATUS', 'Court status must be Active or Under Maintenance.');
  }

  const pool = getPool();
  const existing = await findCourtByCode(pool, courtCode);
  if (!existing) {
    throw new AppError(404, 'COURT_NOT_FOUND', 'Court not found.');
  }

  if (existing.status === targetStatus) {
    throw new AppError(409, 'STATUS_UNCHANGED', `Court is already ${existing.status}.`);
  }

  if (targetStatus === 'Under Maintenance') {
    const unresolved = await listUnresolvedBookingsForCourt(pool, courtCode);
    if (unresolved.length > 0) {
      throw new AppError(
        409,
        'COURT_HAS_ACTIVE_BOOKINGS',
        `Cannot set ${existing.name} to maintenance while ${unresolved.length} pending or confirmed booking(s) remain unresolved.`,
        { details: { affectedBookings: formatAffectedBookingSummary(unresolved) } }
      );
    }
  }

  const displayStatus = (s: CourtStatus) => (s === 'Under Maintenance' ? 'Maintenance' : 'Active');
  return {
    type: 'courtStatus',
    targetId: existing.courtCode,
    title:
      targetStatus === 'Under Maintenance'
        ? `Set ${existing.name} to maintenance?`
        : `Reopen ${existing.name}?`,
    description:
      targetStatus === 'Under Maintenance'
        ? 'Customers will no longer be able to select slots on this court until it is reopened.'
        : 'This court will immediately become available for new reservations.',
    changes: [
      { field: 'court', label: 'Court', before: `${existing.courtCode} · ${existing.name}`, after: `${existing.courtCode} · ${existing.name}` },
      { field: 'status', label: 'Status', before: displayStatus(existing.status), after: displayStatus(targetStatus) },
    ],
    version: computeCourtVersion(existing),
    payload: { status: targetStatus },
  };
}

export async function changeCourtStatus(
  courtCode: string,
  input: { status?: unknown; version?: unknown }
): Promise<CourtRow> {
  const targetStatus = input.status;
  if (targetStatus !== 'Active' && targetStatus !== 'Under Maintenance') {
    throw new AppError(400, 'INVALID_STATUS', 'Court status must be Active or Under Maintenance.');
  }
  const version = typeof input.version === 'string' ? input.version.trim() : '';
  if (!version) {
    throw new AppError(400, 'VERSION_REQUIRED', 'Please review the status change before confirming.');
  }

  return withTransaction(async (tx) => {
    const existing = await findCourtByCode(tx, courtCode, true);
    if (!existing) {
      throw new AppError(404, 'COURT_NOT_FOUND', 'Court not found.');
    }

    if (computeCourtVersion(existing) !== version) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Court state changed since you reviewed it. Please refresh and try again.'
      );
    }

    if (existing.status === targetStatus) {
      throw new AppError(409, 'STATUS_UNCHANGED', `Court is already ${existing.status}.`);
    }

    if (targetStatus === 'Under Maintenance') {
      const unresolved = await listUnresolvedBookingsForCourt(tx, courtCode);
      if (unresolved.length > 0) {
        throw new AppError(
          409,
          'COURT_HAS_ACTIVE_BOOKINGS',
          `Cannot set ${existing.name} to maintenance while ${unresolved.length} pending or confirmed booking(s) remain unresolved.`,
          { details: { affectedBookings: formatAffectedBookingSummary(unresolved) } }
        );
      }
    }

    const rows = await updateCourtStatus(tx, courtCode, targetStatus as CourtStatus);
    if (rows !== 1) {
      throw new AppError(409, 'UPDATE_CONFLICT', 'Could not update court status.');
    }

    return {
      ...existing,
      status: targetStatus as CourtStatus,
    };
  });
}
