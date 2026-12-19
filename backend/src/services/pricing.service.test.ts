import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { RentalPriceRow } from '../types/domain.js';
import {
  calculateSlotBreakdown,
  hasPriceRuleOverlap,
  resolveHourlyPriceRule,
} from './pricing.service.js';

const baseRules: RentalPriceRow[] = [
  { ruleId: 'R01', dayType: 'Weekday', startTime: '06:00', endTime: '17:00', hourlyRate: 70000, effectiveDate: '2026-01-01' },
  { ruleId: 'R02', dayType: 'Weekday', startTime: '17:00', endTime: '22:00', hourlyRate: 100000, effectiveDate: '2026-01-01' },
  { ruleId: 'R03', dayType: 'Weekend', startTime: '06:00', endTime: '17:00', hourlyRate: 90000, effectiveDate: '2026-01-01' },
  { ruleId: 'R04', dayType: 'Weekend', startTime: '17:00', endTime: '22:00', hourlyRate: 120000, effectiveDate: '2026-01-01' },
];

describe('pricing.service.ts', () => {
  it('calculates Weekday 16:00-18:00 as 70,000 + 100,000 = 170,000 VND', () => {
    const res = calculateSlotBreakdown(baseRules, '2026-12-21', 16, 18); // Monday
    assert.equal(res.items.length, 2);
    assert.equal(res.items[0]?.hourlyRate, 70000);
    assert.equal(res.items[1]?.hourlyRate, 100000);
    assert.equal(res.quotedPrice, 170000);
  });

  it('calculates Weekend 16:00-18:00 as 90,000 + 120,000 = 210,000 VND', () => {
    const res = calculateSlotBreakdown(baseRules, '2026-12-20', 16, 18); // Sunday
    assert.equal(res.items.length, 2);
    assert.equal(res.items[0]?.hourlyRate, 90000);
    assert.equal(res.items[1]?.hourlyRate, 120000);
    assert.equal(res.quotedPrice, 210000);
  });

  it('applies newer effectiveDate only on or after effectiveDate without breaking earlier hours', () => {
    const withFuture: RentalPriceRow[] = [
      ...baseRules,
      { ruleId: 'R05', dayType: 'Weekday', startTime: '17:00', endTime: '22:00', hourlyRate: 110000, effectiveDate: '2027-01-01' },
    ];
    // Before 2027-01-01 (Monday 2026-12-28)
    const before = calculateSlotBreakdown(withFuture, '2026-12-28', 16, 18);
    assert.equal(before.quotedPrice, 170000);

    // On/after 2027-01-01 (Monday 2027-01-04)
    const after = calculateSlotBreakdown(withFuture, '2027-01-04', 16, 18);
    assert.equal(after.items[0]?.hourlyRate, 70000);
    assert.equal(after.items[1]?.hourlyRate, 110000);
    assert.equal(after.quotedPrice, 180000);
  });

  it('blocks missing price rule instead of returning 0', () => {
    const result = resolveHourlyPriceRule(baseRules, 'Weekday', '2026-12-21', 22, 23);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.reason, 'MISSING_PRICE');
    }
  });

  it('blocks overlapping rules on same dayType and effectiveDate', () => {
    const conflicting: RentalPriceRow[] = [
      ...baseRules,
      { ruleId: 'R99', dayType: 'Weekday', startTime: '16:00', endTime: '19:00', hourlyRate: 85000, effectiveDate: '2026-01-01' },
    ];
    const result = resolveHourlyPriceRule(conflicting, 'Weekday', '2026-12-21', 16, 17);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.reason, 'CONFLICTING_PRICE');
    }
  });

  it('blocks newer-effectiveDate rule that partially cuts into an hour instead of falling back to stale rate', () => {
    const withPartialNewer: RentalPriceRow[] = [
      ...baseRules,
      { ruleId: 'R98', dayType: 'Weekday', startTime: '16:30', endTime: '22:00', hourlyRate: 115000, effectiveDate: '2027-01-01' },
    ];
    // On 2027-01-04 (Monday), 16:00-17:00 is covered by 2026-01-01 R01 but cut in half by 2027-01-01 R98
    const afterResult = resolveHourlyPriceRule(withPartialNewer, 'Weekday', '2027-01-04', 16, 17);
    assert.equal(afterResult.ok, false);
    if (!afterResult.ok) {
      assert.equal(afterResult.reason, 'CONFLICTING_PRICE');
    }
    // Before 2027-01-01, R98 is not yet effective so R01 applies cleanly
    const beforeResult = resolveHourlyPriceRule(withPartialNewer, 'Weekday', '2026-12-28', 16, 17);
    assert.equal(beforeResult.ok, true);
    if (beforeResult.ok) {
      assert.equal(beforeResult.rule.hourlyRate, 70000);
    }
  });

  it('detects rule overlaps on same dayType + effectiveDate while allowing adjacent ranges and self-exclusion', () => {
    assert.equal(
      hasPriceRuleOverlap(baseRules, {
        dayType: 'Weekday',
        effectiveDate: '2026-01-01',
        startTime: '16:00',
        endTime: '18:00',
      }),
      true
    );
    // Adjacent boundary 22:00-23:00 does NOT overlap 17:00-22:00
    assert.equal(
      hasPriceRuleOverlap(baseRules, {
        dayType: 'Weekday',
        effectiveDate: '2026-01-01',
        startTime: '22:00',
        endTime: '23:00',
      }),
      false
    );
    // Editing R02 excludes itself
    assert.equal(
      hasPriceRuleOverlap(
        baseRules,
        {
          dayType: 'Weekday',
          effectiveDate: '2026-01-01',
          startTime: '17:00',
          endTime: '22:00',
        },
        'R02'
      ),
      false
    );
  });
});
