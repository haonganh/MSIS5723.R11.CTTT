import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function requireString(name: string): string {
  const val = process.env[name]?.trim();
  if (!val) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return val;
}

function parseIntEnv(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid integer environment variable: ${name}`);
  }
  return parsed;
}

function parseBoolEnv(name: string, fallback: boolean): boolean {
  const raw = process.env[name]?.trim().toLowerCase();
  if (!raw) return fallback;
  if (raw === 'true' || raw === '1') return true;
  if (raw === 'false' || raw === '0') return false;
  throw new Error(`Invalid boolean environment variable: ${name}`);
}

export interface EnvConfig {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  APP_ORIGIN: string;
  DB_SERVER: string;
  DB_PORT: number;
  DB_DATABASE: string;
  DB_USER: string;
  DB_PASSWORD: string;
  DB_ENCRYPT: boolean;
  DB_TRUST_SERVER_CERTIFICATE: boolean;
  JWT_SECRET: string;
}

let cachedEnv: EnvConfig | null = null;

export function loadEnv(): EnvConfig {
  if (cachedEnv) {
    return cachedEnv;
  }

  const rawNodeEnv = process.env.NODE_ENV?.trim() || 'development';
  if (rawNodeEnv !== 'development' && rawNodeEnv !== 'production' && rawNodeEnv !== 'test') {
    throw new Error(`Invalid NODE_ENV: ${rawNodeEnv}`);
  }

  const loaded: EnvConfig = {
    NODE_ENV: rawNodeEnv,
    PORT: parseIntEnv('PORT', 3000),
    APP_ORIGIN: requireString('APP_ORIGIN').replace(/\/+$/, ''),
    DB_SERVER: requireString('DB_SERVER'),
    DB_PORT: parseIntEnv('DB_PORT', 1433),
    DB_DATABASE: requireString('DB_DATABASE'),
    DB_USER: requireString('DB_USER'),
    DB_PASSWORD: requireString('DB_PASSWORD'),
    DB_ENCRYPT: parseBoolEnv('DB_ENCRYPT', true),
    DB_TRUST_SERVER_CERTIFICATE: parseBoolEnv('DB_TRUST_SERVER_CERTIFICATE', rawNodeEnv !== 'production'),
    JWT_SECRET: requireString('JWT_SECRET'),
  };

  if (loaded.JWT_SECRET.length < 16) {
    throw new Error('JWT_SECRET must be at least 16 characters long');
  }

  cachedEnv = loaded;
  return cachedEnv;
}

export const env: EnvConfig = new Proxy({} as EnvConfig, {
  get(_target, prop) {
    return loadEnv()[prop as keyof EnvConfig];
  },
});
