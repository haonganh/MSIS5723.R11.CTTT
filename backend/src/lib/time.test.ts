import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysVN,
  buildSlotDateTimeVN,
  classifyCancellation,
  formatIsoVN,
  fromSqlDateTimeVN,
  getDateStringVN,
  getDayRangeVN,
  getDayTypeVN,
  parseIsoVN,
  parseTimeToMinutes,
  sqlDateTimeToIsoVN,
  toSqlDateTimeVN,
} from './time.js';

describe('time.ts (Asia/Ho_Chi_Minh timezone & SQL DATETIME round-trip)', () => {
  it('round-trips +07:00 ISO -> SQL wall-clock Date -> +07:00 ISO with zero 7-hour drift', () => {
    const input = '2026-12-21T18:00:00+07:00';
    const instant = parseIsoVN(input);
    const sqlWall = toSqlDateTimeVN(instant);

    // Tedious useUTC:true sends UTC components verbatim to SQL DATETIME
    assert.equal(sqlWall.getUTCFullYear(), 2026);
    assert.equal(sqlWall.getUTCMonth(), 11);
    assert.equal(sqlWall.getUTCDate(), 21);
    assert.equal(sqlWall.getUTCHours(), 18);
    assert.equal(sqlWall.getUTCMinutes(), 0);
    assert.equal(sqlWall.getUTCSeconds(), 0);

    const restoredInstant = fromSqlDateTimeVN(sqlWall);
    assert.equal(restoredInstant.getTime(), instant.getTime());
    assert.equal(sqlDateTimeToIsoVN(sqlWall), input);
    assert.equal(formatIsoVN(restoredInstant), input);
  });

  it('truncates milliseconds so JS and SQL DATETIME never disagree on boundaries', () => {
    const withMs = new Date('2026-12-21T07:00:00.987Z'); // 14:00:00.987 +07:00
    const sqlWall = toSqlDateTimeVN(withMs);
    assert.equal(sqlWall.getUTCMilliseconds(), 0);
    assert.equal(sqlDateTimeToIsoVN(sqlWall), '2026-12-21T14:00:00+07:00');
  });

  it('classifies exact 4-hour cancellation boundary: 14:00 Free, 14:00:01 and 14:01 Late for 18:00 play', () => {
    const start1800 = parseIsoVN('2026-12-21T18:00:00+07:00');
    const sub1400 = parseIsoVN('2026-12-21T14:00:00+07:00');
    const sub140001 = parseIsoVN('2026-12-21T14:00:01+07:00');
    const sub1401 = parseIsoVN('2026-12-21T14:01:00+07:00');

    assert.equal(classifyCancellation(sub1400, start1800), 'Free');
    assert.equal(classifyCancellation(sub140001, start1800), 'Late');
    assert.equal(classifyCancellation(sub1401, start1800), 'Late');
  });

  it('identifies Weekday vs Weekend in VN dates accurately', () => {
    // 2026-12-18 = Friday, 2026-12-19 = Saturday, 2026-12-20 = Sunday, 2026-12-21 = Monday
    assert.equal(getDayTypeVN('2026-12-18'), 'Weekday');
    assert.equal(getDayTypeVN('2026-12-19'), 'Weekend');
    assert.equal(getDayTypeVN('2026-12-20'), 'Weekend');
    assert.equal(getDayTypeVN('2026-12-21'), 'Weekday');
  });

  it('handles VN midnight boundaries accurately (23:59 +07:00 vs 00:00 +07:00)', () => {
    const lateNight = parseIsoVN('2026-12-21T23:59:59+07:00');
    const nextMorning = parseIsoVN('2026-12-22T00:00:00+07:00');
    assert.equal(getDateStringVN(lateNight), '2026-12-21');
    assert.equal(getDateStringVN(nextMorning), '2026-12-22');

    const range = getDayRangeVN('2026-12-21');
    assert.equal(formatIsoVN(range.startInstant), '2026-12-21T00:00:00+07:00');
    assert.equal(formatIsoVN(range.endExclusiveInstant), '2026-12-22T00:00:00+07:00');
    assert.ok(lateNight >= range.startInstant && lateNight < range.endExclusiveInstant);
    assert.ok(!(nextMorning < range.endExclusiveInstant));
  });

  it('rejects naive timestamps and invalid calendar dates', () => {
    assert.throws(() => parseIsoVN('2026-12-21T18:00:00'));
    assert.throws(() => parseIsoVN('2026-02-30T10:00:00+07:00'));
    assert.throws(() => getDayTypeVN('2026-02-29'));
    assert.throws(() => parseTimeToMinutes('25:00'));
    assert.equal(parseTimeToMinutes('06:00'), 360);
    assert.equal(addDaysVN('2026-12-31', 1), '2027-01-01');
    assert.equal(formatIsoVN(buildSlotDateTimeVN('2026-12-21', 16)), '2026-12-21T16:00:00+07:00');
  });
});
