import { createRequest, sql, type DbExecutor } from '../config/db.js';
import type { SafeUserAccount, UserAccountRow, UserRole, UserStatus } from '../types/domain.js';

function mapSafeAccount(row: Record<string, unknown>): SafeUserAccount {
  return {
    accountId: String(row.accountId),
    username: String(row.username),
    name: String(row.name),
    email: String(row.email),
    phone: String(row.phone),
    role: row.role as UserRole,
    status: row.status as UserStatus,
  };
}

export async function findAccountByUsernameForAuth(
  executor: DbExecutor,
  username: string
): Promise<UserAccountRow | null> {
  const result = await createRequest(executor)
    .input('username', sql.VarChar(50), username)
    .query(`
      SELECT accountId, username, passwordHash, [name], email, phone, [role], [status]
      FROM dbo.USER_ACCOUNT
      WHERE username = @username
    `);
  const row = result.recordset[0] as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    ...mapSafeAccount(row),
    passwordHash: String(row.passwordHash),
  };
}

export async function findSafeAccountById(
  executor: DbExecutor,
  accountId: string,
  lock = false
): Promise<SafeUserAccount | null> {
  const hint = lock ? 'WITH (UPDLOCK, HOLDLOCK)' : '';
  const result = await createRequest(executor)
    .input('accountId', sql.VarChar(20), accountId)
    .query(`
      SELECT accountId, username, [name], email, phone, [role], [status]
      FROM dbo.USER_ACCOUNT ${hint}
      WHERE accountId = @accountId
    `);
  const row = result.recordset[0] as Record<string, unknown> | undefined;
  return row ? mapSafeAccount(row) : null;
}

export async function existsUsername(
  executor: DbExecutor,
  username: string,
  excludeAccountId?: string
): Promise<boolean> {
  const req = createRequest(executor).input('username', sql.VarChar(50), username);
  let query = `SELECT 1 AS found FROM dbo.USER_ACCOUNT WHERE username = @username`;
  if (excludeAccountId) {
    req.input('excludeAccountId', sql.VarChar(20), excludeAccountId);
    query += ` AND accountId <> @excludeAccountId`;
  }
  const result = await req.query(query);
  return result.recordset.length > 0;
}

export async function listManageableAccounts(executor: DbExecutor): Promise<SafeUserAccount[]> {
  const result = await createRequest(executor).query(`
    SELECT accountId, username, [name], email, phone, [role], [status]
    FROM dbo.USER_ACCOUNT
    WHERE [role] IN ('Customer', 'Reception Staff')
    ORDER BY
      CASE WHEN [role] = 'Reception Staff' THEN 0 ELSE 1 END,
      username ASC
  `);
  return result.recordset.map((r) => mapSafeAccount(r as Record<string, unknown>));
}

export async function insertAccount(
  executor: DbExecutor,
  data: {
    accountId: string;
    username: string;
    passwordHash: string;
    name: string;
    email: string;
    phone: string;
    role: 'Customer' | 'Reception Staff';
    status: 'Active';
  }
): Promise<SafeUserAccount> {
  await createRequest(executor)
    .input('accountId', sql.VarChar(20), data.accountId)
    .input('username', sql.VarChar(50), data.username)
    .input('passwordHash', sql.VarChar(255), data.passwordHash)
    .input('name', sql.NVarChar(100), data.name)
    .input('email', sql.VarChar(100), data.email)
    .input('phone', sql.VarChar(15), data.phone)
    .input('role', sql.VarChar(30), data.role)
    .input('status', sql.VarChar(20), data.status)
    .query(`
      INSERT INTO dbo.USER_ACCOUNT
        (accountId, username, passwordHash, [name], email, phone, [role], [status])
      VALUES
        (@accountId, @username, @passwordHash, @name, @email, @phone, @role, @status)
    `);
  return {
    accountId: data.accountId,
    username: data.username,
    name: data.name,
    email: data.email,
    phone: data.phone,
    role: data.role,
    status: data.status,
  };
}

export async function updateCustomerProfile(
  executor: DbExecutor,
  accountId: string,
  data: { name: string; email: string; phone: string }
): Promise<number> {
  const res = await createRequest(executor)
    .input('accountId', sql.VarChar(20), accountId)
    .input('name', sql.NVarChar(100), data.name)
    .input('email', sql.VarChar(100), data.email)
    .input('phone', sql.VarChar(15), data.phone)
    .query(`
      UPDATE dbo.USER_ACCOUNT
      SET [name] = @name, email = @email, phone = @phone
      WHERE accountId = @accountId
    `);
  return res.rowsAffected[0] ?? 0;
}

export async function updateManagedAccount(
  executor: DbExecutor,
  accountId: string,
  data: { username: string; name: string; email: string; phone: string }
): Promise<number> {
  const res = await createRequest(executor)
    .input('accountId', sql.VarChar(20), accountId)
    .input('username', sql.VarChar(50), data.username)
    .input('name', sql.NVarChar(100), data.name)
    .input('email', sql.VarChar(100), data.email)
    .input('phone', sql.VarChar(15), data.phone)
    .query(`
      UPDATE dbo.USER_ACCOUNT
      SET username = @username, [name] = @name, email = @email, phone = @phone
      WHERE accountId = @accountId AND [role] IN ('Customer', 'Reception Staff')
    `);
  return res.rowsAffected[0] ?? 0;
}

export async function updateManagedAccountStatus(
  executor: DbExecutor,
  accountId: string,
  status: UserStatus
): Promise<number> {
  const res = await createRequest(executor)
    .input('accountId', sql.VarChar(20), accountId)
    .input('status', sql.VarChar(20), status)
    .query(`
      UPDATE dbo.USER_ACCOUNT
      SET [status] = @status
      WHERE accountId = @accountId AND [role] IN ('Customer', 'Reception Staff')
    `);
  return res.rowsAffected[0] ?? 0;
}
