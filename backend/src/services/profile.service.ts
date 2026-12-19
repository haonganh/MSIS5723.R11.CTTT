import { getPool, withTransaction } from '../config/db.js';
import { AppError } from '../lib/AppError.js';
import {
  findSafeAccountById,
  updateCustomerProfile,
} from '../repositories/accounts.repository.js';
import { validateContactFields } from './accounts.service.js';
import type { SafeUserAccount } from '../types/domain.js';

export async function getOwnProfile(accountId: string): Promise<SafeUserAccount> {
  const account = await findSafeAccountById(getPool(), accountId);
  if (!account) {
    throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Profile not found.');
  }
  return account;
}

export async function updateOwnProfile(
  accountId: string,
  input: { name?: unknown; email?: unknown; phone?: unknown }
): Promise<SafeUserAccount> {
  const valid = validateContactFields({
    name: input.name,
    email: input.email,
    phone: input.phone,
  });

  return withTransaction(async (tx) => {
    const existing = await findSafeAccountById(tx, accountId, true);
    if (!existing) {
      throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'Profile not found.');
    }

    const rows = await updateCustomerProfile(tx, accountId, {
      name: valid.name,
      email: valid.email,
      phone: valid.phone,
    });
    if (rows !== 1) {
      throw new AppError(409, 'UPDATE_CONFLICT', 'Profile could not be updated.');
    }

    return {
      ...existing,
      name: valid.name,
      email: valid.email,
      phone: valid.phone,
    };
  });
}
