import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getPool, withTransaction } from '../config/db.js';
import { AppError } from '../lib/AppError.js';
import { generateId } from '../lib/ids.js';
import {
  existsUsername,
  findAccountByUsernameForAuth,
  insertAccount,
} from '../repositories/accounts.repository.js';
import { BCRYPT_ROUNDS, validateContactFields } from './accounts.service.js';
import type { SafeUserAccount, UserRole } from '../types/domain.js';

export const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 hours

export async function registerCustomer(input: {
  name?: unknown;
  username?: unknown;
  email?: unknown;
  phone?: unknown;
  password?: unknown;
}): Promise<SafeUserAccount> {
  const valid = validateContactFields({
    ...input,
    requireUsername: true,
    requirePassword: true,
  });

  const passwordHash = await bcrypt.hash(valid.password!, BCRYPT_ROUNDS);

  return withTransaction(async (tx) => {
    const taken = await existsUsername(tx, valid.username!);
    if (taken) {
      throw new AppError(409, 'USERNAME_TAKEN', 'This username is already taken.', {
        fieldErrors: { username: 'This username is already taken.' },
      });
    }

    const accountId = generateId('U');
    return insertAccount(tx, {
      accountId,
      username: valid.username!,
      passwordHash,
      name: valid.name,
      email: valid.email,
      phone: valid.phone,
      role: 'Customer',
      status: 'Active',
    });
  });
}

export async function loginAccount(input: {
  username?: unknown;
  password?: unknown;
}): Promise<{
  token: string;
  user: { accountId: string; username: string; name: string; role: UserRole };
}> {
  const username = typeof input.username === 'string' ? input.username.trim() : '';
  const password = typeof input.password === 'string' ? input.password : '';

  const fieldErrors: Record<string, string> = {};
  if (!username) fieldErrors.username = 'Username is required.';
  if (!password) fieldErrors.password = 'Password is required.';
  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Enter your username and password.', {
      fieldErrors,
    });
  }

  const account = await findAccountByUsernameForAuth(getPool(), username);
  if (!account) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid username or password.');
  }

  const passwordMatches = await bcrypt.compare(password, account.passwordHash);
  if (!passwordMatches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid username or password.');
  }

  if (account.status !== 'Active') {
    throw new AppError(
      403,
      'ACCOUNT_INACTIVE',
      'This account has been disabled and cannot sign in.'
    );
  }

  const token = jwt.sign({ sub: account.accountId }, env.JWT_SECRET, {
    expiresIn: '8h',
  });

  return {
    token,
    user: {
      accountId: account.accountId,
      username: account.username,
      name: account.name,
      role: account.role,
    },
  };
}
