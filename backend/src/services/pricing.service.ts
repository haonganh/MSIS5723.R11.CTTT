import { getPool, withTransaction } from '../config/db.js';
import { AppError } from '../lib/AppError.js';
import { generateId } from '../lib/ids.js';
import {
  getDayTypeVN,
  normalizeTimeHHmm,
  parseDateStringVN,
  parseTimeToMinutes,
} from '../lib/time.js';
import {
  findPriceRuleById,
  insertPriceRule,
  listAllPriceRules,
  listPriceRulesForDayTypeAndEffective,
  updatePriceRule,
} from '../repositories/prices.repository.js';
import { hashVersion } from './accounts.service.js';
import type {
  DayType,
  ManagerReviewResult,
  QuoteItem,
  RentalPriceRow,
} from '../types/domain.js';

export type HourlyRuleResolution =
  | { ok: true; rule: RentalPriceRow }
  | { ok: false; reason: 'MISSING_PRICE' | 'CONFLICTING_PRICE' };

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function resolveHourlyPriceRule(
  allRules: RentalPriceRow[],
  dayType: DayType,
  playDate: string,
  startHour: number,
  endHour: number
): HourlyRuleResolution {
  const slotStartMin = startHour * 60;
  const slotEndMin = endHour * 60;

  // Filter rules matching dayType, effectiveDate <= playDate, and covering the full hour [slotStartMin, slotEndMin)
  const covering = allRules.filter((rule) => {
    if (rule.dayType !== dayType) return false;
    if (rule.effectiveDate > playDate) return false;
    const ruleStart = parseTimeToMinutes(rule.startTime);
    const ruleEnd = parseTimeToMinutes(rule.endTime);
    return ruleStart <= slotStartMin && ruleEnd >= slotEndMin;
  });

  if (covering.length === 0) {
    return { ok: false, reason: 'MISSING_PRICE' };
  }

  // Pick the most recent effectiveDate <= playDate
  let latestEffective = covering[0]!.effectiveDate;
  for (const r of covering) {
    if (r.effectiveDate > latestEffective) {
      latestEffective = r.effectiveDate;
    }
  }

  const latestMatches = covering.filter((r) => r.effectiveDate === latestEffective);
  if (latestMatches.length > 1) {
    return { ok: false, reason: 'CONFLICTING_PRICE' };
  }

  // Also ensure no partial overlapping rule at the same or newer effectiveDate (<= playDate) cuts into this hour
  const partialOverlap = allRules.some((rule) => {
    if (rule.dayType !== dayType) return false;
    if (rule.effectiveDate < latestEffective || rule.effectiveDate > playDate) return false;
    if (rule.ruleId === latestMatches[0]!.ruleId) return false;
    const ruleStart = parseTimeToMinutes(rule.startTime);
    const ruleEnd = parseTimeToMinutes(rule.endTime);
    return ruleStart < slotEndMin && ruleEnd > slotStartMin;
  });

  if (partialOverlap) {
    return { ok: false, reason: 'CONFLICTING_PRICE' };
  }

  return { ok: true, rule: latestMatches[0]! };
}

export function calculateSlotBreakdown(
  allRules: RentalPriceRow[],
  playDate: string,
  startHour: number,
  endHour: number
): { items: QuoteItem[]; quotedPrice: number } {
  if (!Number.isInteger(startHour) || !Number.isInteger(endHour) || startHour >= endHour) {
    throw new AppError(400, 'INVALID_TIME_RANGE', 'End time must be after start time.');
  }

  const dayType = getDayTypeVN(playDate);
  const items: QuoteItem[] = [];
  let total = 0;

  for (let h = startHour; h < endHour; h++) {
    const resolved = resolveHourlyPriceRule(allRules, dayType, playDate, h, h + 1);
    if (!resolved.ok) {
      if (resolved.reason === 'CONFLICTING_PRICE') {
        throw new AppError(
          409,
          'PRICING_CONFLICT',
          `Conflicting price rules found for ${pad2(h)}:00–${pad2(h + 1)}:00 on ${playDate}.`
        );
      }
      throw new AppError(
        409,
        'PRICING_UNAVAILABLE',
        `No valid rental price rule covers ${pad2(h)}:00–${pad2(h + 1)}:00 on ${playDate}.`
      );
    }

    items.push({
      startTime: `${pad2(h)}:00`,
      endTime: `${pad2(h + 1)}:00`,
      dayType,
      ruleId: resolved.rule.ruleId,
      hourlyRate: resolved.rule.hourlyRate,
    });
    total += resolved.rule.hourlyRate;
  }

  return { items, quotedPrice: total };
}

export function hasPriceRuleOverlap(
  existingRules: RentalPriceRow[],
  candidate: { dayType: DayType; effectiveDate: string; startTime: string; endTime: string },
  excludeRuleId?: string
): boolean {
  const candStart = parseTimeToMinutes(candidate.startTime);
  const candEnd = parseTimeToMinutes(candidate.endTime);
  return existingRules.some((rule) => {
    if (excludeRuleId && rule.ruleId === excludeRuleId) return false;
    if (rule.dayType !== candidate.dayType) return false;
    if (rule.effectiveDate !== candidate.effectiveDate) return false;
    const ruleStart = parseTimeToMinutes(rule.startTime);
    const ruleEnd = parseTimeToMinutes(rule.endTime);
    return ruleStart < candEnd && ruleEnd > candStart;
  });
}

export function computePriceRuleVersion(rule: RentalPriceRow): string {
  return hashVersion([
    rule.ruleId,
    rule.dayType,
    rule.startTime,
    rule.endTime,
    rule.hourlyRate,
    rule.effectiveDate,
  ]);
}

export function computePriceBucketVersion(rules: RentalPriceRow[]): string {
  const sorted = [...rules].sort((a, b) => a.ruleId.localeCompare(b.ruleId));
  return hashVersion(
    sorted.map((r) => `${r.ruleId}:${r.startTime}-${r.endTime}:${r.hourlyRate}`)
  );
}

function validatePriceRuleInput(input: {
  dayType?: unknown;
  startTime?: unknown;
  endTime?: unknown;
  hourlyRate?: unknown;
  effectiveDate?: unknown;
}): Omit<RentalPriceRow, 'ruleId'> {
  const fieldErrors: Record<string, string> = {};

  const dayType = input.dayType;
  if (dayType !== 'Weekday' && dayType !== 'Weekend') {
    fieldErrors.dayType = 'Day type must be Weekday or Weekend.';
  }

  let startTime = '';
  let endTime = '';
  let startMin = -1;
  let endMin = -1;

  if (typeof input.startTime !== 'string' || !input.startTime.trim()) {
    fieldErrors.startTime = 'Start time is required.';
  } else {
    try {
      startTime = normalizeTimeHHmm(input.startTime);
      startMin = parseTimeToMinutes(startTime);
    } catch {
      fieldErrors.startTime = 'Use HH:mm format (00:00–23:59).';
    }
  }

  if (typeof input.endTime !== 'string' || !input.endTime.trim()) {
    fieldErrors.endTime = 'End time is required.';
  } else {
    try {
      endTime = normalizeTimeHHmm(input.endTime);
      endMin = parseTimeToMinutes(endTime);
    } catch {
      fieldErrors.endTime = 'Use HH:mm format (00:00–23:59).';
    }
  }

  if (startMin >= 0 && endMin >= 0 && startMin >= endMin) {
    fieldErrors.endTime = 'End time must be after start time.';
  }

  const rawRate =
    typeof input.hourlyRate === 'number'
      ? input.hourlyRate
      : typeof input.hourlyRate === 'string' && input.hourlyRate.trim() !== ''
        ? Number(input.hourlyRate)
        : Number.NaN;
  if (!Number.isFinite(rawRate) || rawRate <= 0) {
    fieldErrors.hourlyRate = 'Hourly rate must be greater than 0 VND.';
  } else if (rawRate > 100000000) {
    fieldErrors.hourlyRate = 'Hourly rate is out of allowed range.';
  }

  const effectiveDate = typeof input.effectiveDate === 'string' ? input.effectiveDate.trim() : '';
  if (!effectiveDate) {
    fieldErrors.effectiveDate = 'Effective date is required.';
  } else {
    try {
      parseDateStringVN(effectiveDate);
    } catch {
      fieldErrors.effectiveDate = 'Effective date must be a valid YYYY-MM-DD date.';
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please fix the highlighted fields.', {
      fieldErrors,
    });
  }

  return {
    dayType: dayType as DayType,
    startTime,
    endTime,
    hourlyRate: Math.round(rawRate * 100) / 100,
    effectiveDate,
  };
}

export async function getAllPriceRules(): Promise<RentalPriceRow[]> {
  return listAllPriceRules(getPool());
}

export async function getPriceRuleById(ruleId: string): Promise<RentalPriceRow> {
  const rule = await findPriceRuleById(getPool(), ruleId);
  if (!rule) {
    throw new AppError(404, 'PRICE_RULE_NOT_FOUND', 'Price rule not found.');
  }
  return rule;
}

function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ₫`;
}

export async function reviewPriceRule(
  ruleId: string | null,
  input: {
    dayType?: unknown;
    startTime?: unknown;
    endTime?: unknown;
    hourlyRate?: unknown;
    effectiveDate?: unknown;
  }
): Promise<ManagerReviewResult> {
  const valid = validatePriceRuleInput(input);
  const pool = getPool();

  if (ruleId) {
    const existing = await findPriceRuleById(pool, ruleId);
    if (!existing) {
      throw new AppError(404, 'PRICE_RULE_NOT_FOUND', 'Price rule not found.');
    }

    const bucket = await listPriceRulesForDayTypeAndEffective(
      pool,
      valid.dayType,
      valid.effectiveDate
    );
    if (hasPriceRuleOverlap(bucket, valid, ruleId)) {
      throw new AppError(
        409,
        'PRICE_RULE_OVERLAP',
        `This time range overlaps an existing ${valid.dayType} rule effective on ${valid.effectiveDate}.`,
        { fieldErrors: { startTime: 'Time range overlaps an existing rule for this date.' } }
      );
    }

    const changes = [
      { field: 'dayType', label: 'Day type', before: existing.dayType, after: valid.dayType },
      {
        field: 'timeRange',
        label: 'Time range',
        before: `${existing.startTime} – ${existing.endTime}`,
        after: `${valid.startTime} – ${valid.endTime}`,
      },
      {
        field: 'hourlyRate',
        label: 'Hourly rate',
        before: formatVnd(existing.hourlyRate),
        after: formatVnd(valid.hourlyRate),
      },
      {
        field: 'effectiveDate',
        label: 'Effective from',
        before: existing.effectiveDate,
        after: valid.effectiveDate,
      },
    ];

    if (!changes.some((c) => c.before !== c.after)) {
      throw new AppError(400, 'NO_CHANGES', 'No price rule fields were modified.');
    }

    return {
      type: 'priceRule',
      targetId: existing.ruleId,
      title: 'Review price rule changes',
      description: 'Existing bookings keep their original quoted price. New quotes will use applicable rates.',
      changes,
      version: computePriceRuleVersion(existing),
      payload: valid,
    };
  }

  const bucket = await listPriceRulesForDayTypeAndEffective(
    pool,
    valid.dayType,
    valid.effectiveDate
  );
  if (hasPriceRuleOverlap(bucket, valid)) {
    throw new AppError(
      409,
      'PRICE_RULE_OVERLAP',
      `This time range overlaps an existing ${valid.dayType} rule effective on ${valid.effectiveDate}.`,
      { fieldErrors: { startTime: 'Time range overlaps an existing rule for this date.' } }
    );
  }

  return {
    type: 'priceRule',
    targetId: null,
    title: 'Review new price rule',
    description: 'Confirm this new rental price rule. Existing bookings keep their saved quoted price.',
    changes: [
      { field: 'dayType', label: 'Day type', before: '—', after: valid.dayType },
      { field: 'timeRange', label: 'Time range', before: '—', after: `${valid.startTime} – ${valid.endTime}` },
      { field: 'hourlyRate', label: 'Hourly rate', before: '—', after: formatVnd(valid.hourlyRate) },
      { field: 'effectiveDate', label: 'Effective from', before: '—', after: valid.effectiveDate },
    ],
    version: computePriceBucketVersion(bucket),
    payload: valid,
  };
}

export async function createPriceRule(input: {
  dayType?: unknown;
  startTime?: unknown;
  endTime?: unknown;
  hourlyRate?: unknown;
  effectiveDate?: unknown;
  version?: unknown;
}): Promise<RentalPriceRow> {
  const version = typeof input.version === 'string' ? input.version.trim() : '';
  if (!version) {
    throw new AppError(400, 'VERSION_REQUIRED', 'Please review the price rule before confirming.');
  }

  const valid = validatePriceRuleInput(input);

  return withTransaction(async (tx) => {
    const bucket = await listPriceRulesForDayTypeAndEffective(
      tx,
      valid.dayType,
      valid.effectiveDate,
      true
    );

    if (computePriceBucketVersion(bucket) !== version) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Price rules for this date changed since you reviewed them. Please review again.'
      );
    }

    if (hasPriceRuleOverlap(bucket, valid)) {
      throw new AppError(
        409,
        'PRICE_RULE_OVERLAP',
        `This time range overlaps an existing ${valid.dayType} rule effective on ${valid.effectiveDate}.`,
        { fieldErrors: { startTime: 'Time range overlaps an existing rule for this date.' } }
      );
    }

    const ruleId = generateId('R');
    return insertPriceRule(tx, { ruleId, ...valid });
  });
}

export async function editPriceRule(
  ruleId: string,
  input: {
    dayType?: unknown;
    startTime?: unknown;
    endTime?: unknown;
    hourlyRate?: unknown;
    effectiveDate?: unknown;
    version?: unknown;
  }
): Promise<RentalPriceRow> {
  const version = typeof input.version === 'string' ? input.version.trim() : '';
  if (!version) {
    throw new AppError(400, 'VERSION_REQUIRED', 'Please review the price rule before confirming.');
  }

  const valid = validatePriceRuleInput(input);

  return withTransaction(async (tx) => {
    const existing = await findPriceRuleById(tx, ruleId, true);
    if (!existing) {
      throw new AppError(404, 'PRICE_RULE_NOT_FOUND', 'Price rule not found.');
    }

    if (computePriceRuleVersion(existing) !== version) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'This price rule changed since you reviewed it. Please review the latest values again.'
      );
    }

    const bucket = await listPriceRulesForDayTypeAndEffective(
      tx,
      valid.dayType,
      valid.effectiveDate,
      true
    );
    if (hasPriceRuleOverlap(bucket, valid, ruleId)) {
      throw new AppError(
        409,
        'PRICE_RULE_OVERLAP',
        `This time range overlaps an existing ${valid.dayType} rule effective on ${valid.effectiveDate}.`,
        { fieldErrors: { startTime: 'Time range overlaps an existing rule for this date.' } }
      );
    }

    const updated = await updatePriceRule(tx, ruleId, valid);
    if (updated !== 1) {
      throw new AppError(409, 'UPDATE_CONFLICT', 'Price rule could not be updated.');
    }

    return { ruleId, ...valid };
  });
}
