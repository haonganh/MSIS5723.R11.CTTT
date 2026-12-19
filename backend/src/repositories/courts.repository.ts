import { createRequest, sql, type DbExecutor } from '../config/db.js';
import { formatSqlTime } from '../lib/time.js';
import type { CourtRow, CourtStatus } from '../types/domain.js';

function mapCourt(row: Record<string, unknown>): CourtRow {
  return {
    courtCode: String(row.courtCode),
    name: String(row.name),
    openingTime: formatSqlTime(row.openingTime as Date | string),
    closingTime: formatSqlTime(row.closingTime as Date | string),
    status: row.status as CourtStatus,
  };
}

export async function listAllCourts(executor: DbExecutor): Promise<CourtRow[]> {
  const res = await createRequest(executor).query(`
    SELECT courtCode, [name], openingTime, closingTime, [status]
    FROM dbo.COURT
    ORDER BY courtCode ASC
  `);
  return res.recordset.map((r) => mapCourt(r as Record<string, unknown>));
}

export async function findCourtByCode(
  executor: DbExecutor,
  courtCode: string,
  lock = false
): Promise<CourtRow | null> {
  const hint = lock ? 'WITH (UPDLOCK, HOLDLOCK)' : '';
  const res = await createRequest(executor)
    .input('courtCode', sql.VarChar(20), courtCode)
    .query(`
      SELECT courtCode, [name], openingTime, closingTime, [status]
      FROM dbo.COURT ${hint}
      WHERE courtCode = @courtCode
    `);
  const row = res.recordset[0] as Record<string, unknown> | undefined;
  return row ? mapCourt(row) : null;
}

export async function insertCourt(
  executor: DbExecutor,
  data: {
    courtCode: string;
    name: string;
    openingTime: string;
    closingTime: string;
    status: 'Active';
  }
): Promise<CourtRow> {
  await createRequest(executor)
    .input('courtCode', sql.VarChar(20), data.courtCode)
    .input('name', sql.NVarChar(100), data.name)
    .input('openingTime', sql.VarChar(8), `${data.openingTime}:00`)
    .input('closingTime', sql.VarChar(8), `${data.closingTime}:00`)
    .input('status', sql.VarChar(30), data.status)
    .query(`
      INSERT INTO dbo.COURT (courtCode, [name], openingTime, closingTime, [status])
      VALUES (@courtCode, @name, CAST(@openingTime AS TIME), CAST(@closingTime AS TIME), @status)
    `);
  return { ...data };
}

export async function updateCourtInfo(
  executor: DbExecutor,
  courtCode: string,
  data: { name: string; openingTime: string; closingTime: string }
): Promise<number> {
  const res = await createRequest(executor)
    .input('courtCode', sql.VarChar(20), courtCode)
    .input('name', sql.NVarChar(100), data.name)
    .input('openingTime', sql.VarChar(8), `${data.openingTime}:00`)
    .input('closingTime', sql.VarChar(8), `${data.closingTime}:00`)
    .query(`
      UPDATE dbo.COURT
      SET [name] = @name,
          openingTime = CAST(@openingTime AS TIME),
          closingTime = CAST(@closingTime AS TIME)
      WHERE courtCode = @courtCode
    `);
  return res.rowsAffected[0] ?? 0;
}

export async function updateCourtStatus(
  executor: DbExecutor,
  courtCode: string,
  status: CourtStatus
): Promise<number> {
  const res = await createRequest(executor)
    .input('courtCode', sql.VarChar(20), courtCode)
    .input('status', sql.VarChar(30), status)
    .query(`
      UPDATE dbo.COURT
      SET [status] = @status
      WHERE courtCode = @courtCode
    `);
  return res.rowsAffected[0] ?? 0;
}
