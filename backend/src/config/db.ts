import sql from 'mssql';
import { env } from './env.js';

export type DbExecutor = sql.ConnectionPool | sql.Transaction;

function buildDbConfig(): sql.config {
  return {
    server: env.DB_SERVER,
    port: env.DB_PORT,
    database: env.DB_DATABASE,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    pool: {
      max: 15,
      min: 1,
      idleTimeoutMillis: 30000,
    },
    options: {
      encrypt: env.DB_ENCRYPT,
      trustServerCertificate: env.DB_TRUST_SERVER_CERTIFICATE,
      useUTC: true,
      enableArithAbort: true,
    },
    connectionTimeout: 15000,
    requestTimeout: 15000,
  };
}

let pool: sql.ConnectionPool | null = null;

export async function connectDb(): Promise<sql.ConnectionPool> {
  if (pool && pool.connected) {
    return pool;
  }
  const nextPool = new sql.ConnectionPool(buildDbConfig());
  await nextPool.connect();
  await nextPool.request().query('SELECT 1 AS ok');
  pool = nextPool;
  return pool;
}

export function getPool(): sql.ConnectionPool {
  if (!pool || !pool.connected) {
    throw new Error('Database connection pool is not initialized.');
  }
  return pool;
}

export function createRequest(executor: DbExecutor): sql.Request {
  if (executor instanceof sql.Transaction) {
    return new sql.Request(executor);
  }
  return new sql.Request(executor);
}

export async function withTransaction<T>(fn: (tx: sql.Transaction) => Promise<T>): Promise<T> {
  const currentPool = getPool();
  const tx = new sql.Transaction(currentPool);
  await tx.begin(sql.ISOLATION_LEVEL.READ_COMMITTED);
  try {
    const result = await fn(tx);
    await tx.commit();
    return result;
  } catch (err) {
    try {
      await tx.rollback();
    } catch {
      // Transaction may already be aborted by SQL Server
    }
    throw err;
  }
}

export async function closeDb(): Promise<void> {
  if (pool) {
    const closing = pool;
    pool = null;
    await closing.close();
  }
}

export { sql };
