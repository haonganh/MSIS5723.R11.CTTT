import { createRequest, sql, type DbExecutor } from '../config/db.js';
import { formatSqlDate, formatSqlTime } from '../lib/time.js';
import type { DayType, RentalPriceRow } from '../types/domain.js';

function mapPrice(row: Record<string, unknown>): RentalPriceRow {
  return {
    ruleId: String(row.ruleId),
    dayType: row.dayType as DayType,
    startTime: formatSqlTime(row.startTime as Date | string),
    endTime: formatSqlTime(row.endTime as Date | string),
    hourlyRate: Number(row.hourlyRate),
    effectiveDate: formatSqlDate(row.effectiveDate as Date | string),
  };
}

export async function listAllPriceRules(
  executor: DbExecutor,
  lock = false
): Promise<RentalPriceRow[]> {
  const hint = lock ? 'WITH (UPDLOCK, HOLDLOCK)' : '';
  const res = await createRequest(executor).query(`
    SELECT ruleId, dayType, startTime, endTime, hourlyRate, effectiveDate
    FROM dbo.RENTAL_PRICE ${hint}
    ORDER BY effectiveDate DESC, dayType ASC, startTime ASC
  `);
  return res.recordset.map((r) => mapPrice(r as Record<string, unknown>));
}

export async function findPriceRuleById(
  executor: DbExecutor,
  ruleId: string,
  lock = false
): Promise<RentalPriceRow | null> {
  const hint = lock ? 'WITH (UPDLOCK, HOLDLOCK)' : '';
  const res = await createRequest(executor)
    .input('ruleId', sql.VarChar(20), ruleId)
    .query(`
      SELECT ruleId, dayType, startTime, endTime, hourlyRate, effectiveDate
      FROM dbo.RENTAL_PRICE ${hint}
      WHERE ruleId = @ruleId
    `);
  const row = res.recordset[0] as Record<string, unknown> | undefined;
  return row ? mapPrice(row) : null;
}

export async function listPriceRulesForDayTypeAndEffective(
  executor: DbExecutor,
  dayType: DayType,
  effectiveDate: string,
  lock = false
): Promise<RentalPriceRow[]> {
  const hint = lock ? 'WITH (UPDLOCK, HOLDLOCK)' : '';
  const res = await createRequest(executor)
    .input('dayType', sql.VarChar(20), dayType)
    .input('effectiveDate', sql.VarChar(10), effectiveDate)
    .query(`
      SELECT ruleId, dayType, startTime, endTime, hourlyRate, effectiveDate
      FROM dbo.RENTAL_PRICE ${hint}
      WHERE dayType = @dayType AND effectiveDate = CAST(@effectiveDate AS DATE)
      ORDER BY startTime ASC
    `);
  return res.recordset.map((r) => mapPrice(r as Record<string, unknown>));
}

export async function insertPriceRule(
  executor: DbExecutor,
  rule: RentalPriceRow
): Promise<RentalPriceRow> {
  await createRequest(executor)
    .input('ruleId', sql.VarChar(20), rule.ruleId)
    .input('dayType', sql.VarChar(20), rule.dayType)
    .input('startTime', sql.VarChar(8), `${rule.startTime}:00`)
    .input('endTime', sql.VarChar(8), `${rule.endTime}:00`)
    .input('hourlyRate', sql.Decimal(12, 2), rule.hourlyRate)
    .input('effectiveDate', sql.VarChar(10), rule.effectiveDate)
    .query(`
      INSERT INTO dbo.RENTAL_PRICE
        (ruleId, dayType, startTime, endTime, hourlyRate, effectiveDate)
      VALUES
        (@ruleId, @dayType, CAST(@startTime AS TIME), CAST(@endTime AS TIME), @hourlyRate, CAST(@effectiveDate AS DATE))
    `);
  return rule;
}

export async function updatePriceRule(
  executor: DbExecutor,
  ruleId: string,
  data: Omit<RentalPriceRow, 'ruleId'>
): Promise<number> {
  const res = await createRequest(executor)
    .input('ruleId', sql.VarChar(20), ruleId)
    .input('dayType', sql.VarChar(20), data.dayType)
    .input('startTime', sql.VarChar(8), `${data.startTime}:00`)
    .input('endTime', sql.VarChar(8), `${data.endTime}:00`)
    .input('hourlyRate', sql.Decimal(12, 2), data.hourlyRate)
    .input('effectiveDate', sql.VarChar(10), data.effectiveDate)
    .query(`
      UPDATE dbo.RENTAL_PRICE
      SET dayType = @dayType,
          startTime = CAST(@startTime AS TIME),
          endTime = CAST(@endTime AS TIME),
          hourlyRate = @hourlyRate,
          effectiveDate = CAST(@effectiveDate AS DATE)
      WHERE ruleId = @ruleId
    `);
  return res.rowsAffected[0] ?? 0;
}
