import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import { getPool, withTransaction } from '../config/db.js';
import { AppError } from '../lib/AppError.js';
import { generateId } from '../lib/ids.js';
import {
  existsUsername,
  findSafeAccountById,
  insertAccount,
  listManageableAccounts,
  updateManagedAccount,
  updateManagedAccountStatus,
} from '../repositories/accounts.repository.js';
import type { ManagerReviewResult, SafeUserAccount, UserStatus } from '../types/domain.js';

export const BCRYPT_ROUNDS = 12;

export function hashVersion(parts: Array<string | number | null | undefined>): string {
  return crypto.createHash('sha256').update(parts.map((p) => String(p ?? '')).join('|')).digest('hex').slice(0, 24);
}

export function computeAccountVersion(account: SafeUserAccount): string {
  return hashVersion([
    account.accountId,
    account.username,
    account.name,
    account.email,
    account.phone,
    account.role,
    account.status,
  ]);
}

export function validateContactFields(input: {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  username?: unknown;
  password?: unknown;
  requireUsername?: boolean;
  requirePassword?: boolean;
}): {
  name: string;
  email: string;
  phone: string;
  username?: string;
  password?: string;
} {
  const fieldErrors: Record<string, string> = {};

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) {
    fieldErrors.name = 'Full name is required.';
  } else if (name.length > 100) {
    fieldErrors.name = 'Full name must be at most 100 characters.';
  }

  const email = typeof input.email === 'string' ? input.email.trim() : '';
  if (!email) {
    fieldErrors.email = 'Email address is required.';
  } else if (email.length > 100) {
    fieldErrors.email = 'Email address must be at most 100 characters.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    fieldErrors.email = 'Enter a valid email address.';
  }

  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  if (!phone) {
    fieldErrors.phone = 'Phone number is required.';
  } else if (phone.length > 15) {
    fieldErrors.phone = 'Phone number must be at most 15 characters.';
  } else if (!/^[0-9]{9,15}$/.test(phone)) {
    fieldErrors.phone = 'Phone number must contain 9 to 15 digits (leading zeros are preserved).';
  }

  let username: string | undefined;
  if (input.requireUsername) {
    const u = typeof input.username === 'string' ? input.username.trim() : '';
    if (!u) {
      fieldErrors.username = 'Username is required.';
    } else if (u.length < 3 || u.length > 50) {
      fieldErrors.username = 'Username must be between 3 and 50 characters.';
    } else if (!/^[a-zA-Z0-9._-]+$/.test(u)) {
      fieldErrors.username = 'Username may only contain letters, numbers, dots, underscores, and hyphens.';
    } else {
      username = u;
    }
  }

  let password: string | undefined;
  if (input.requirePassword) {
    const p = typeof input.password === 'string' ? input.password : '';
    if (!p) {
      fieldErrors.password = 'Password is required.';
    } else if (p.length < 6 || p.length > 100) {
      fieldErrors.password = 'Password must be between 6 and 100 characters.';
    } else {
      password = p;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please fix the highlighted fields.', {
      fieldErrors,
    });
  }

  return { name, email, phone, username, password };
}

function assertManageableRole(account: SafeUserAccount): void {
  if (account.role === 'Manager') {
    throw new AppError(403, 'FORBIDDEN', 'Manager accounts cannot be modified here.');
  }
}

export async function getManageableAccounts(): Promise<SafeUserAccount[]> {
  return listManageableAccounts(getPool());
}

export async function getManageableAccountById(accountId: string): Promise<SafeUserAccount> {
  const account = await findSafeAccountById(getPool(), accountId);
  if (!account) {
    throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'User account not found.');
  }
  assertManageableRole(account);
  return account;
}

export async function createStaffAccount(input: {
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
      throw new AppError(409, 'USERNAME_TAKEN', 'This username is already in use.', {
        fieldErrors: { username: 'This username is already in use.' },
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
      role: 'Reception Staff',
      status: 'Active',
    });
  });
}

export async function reviewAccountEdit(
  accountId: string,
  input: { name?: unknown; username?: unknown; email?: unknown; phone?: unknown }
): Promise<ManagerReviewResult> {
  const pool = getPool();
  const existing = await findSafeAccountById(pool, accountId);
  if (!existing) {
    throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'User account not found.');
  }
  assertManageableRole(existing);

  const valid = validateContactFields({ ...input, requireUsername: true });
  const taken = await existsUsername(pool, valid.username!, accountId);
  if (taken) {
    throw new AppError(409, 'USERNAME_TAKEN', 'This username is already in use.', {
      fieldErrors: { username: 'This username is already in use.' },
    });
  }

  const changes = [
    { field: 'name', label: 'Full name', before: existing.name, after: valid.name },
    { field: 'username', label: 'Username', before: existing.username, after: valid.username! },
    { field: 'email', label: 'Email', before: existing.email, after: valid.email },
    { field: 'phone', label: 'Phone number', before: existing.phone, after: valid.phone },
  ];

  const hasAnyChange = changes.some((c) => c.before !== c.after);
  if (!hasAnyChange) {
    throw new AppError(400, 'NO_CHANGES', 'No account fields were modified.');
  }

  return {
    type: 'accountEdit',
    targetId: existing.accountId,
    title: 'Review account changes',
    description: `Check the updated details for ${existing.name} (${existing.role}) before saving.`,
    changes,
    version: computeAccountVersion(existing),
    payload: {
      name: valid.name,
      username: valid.username!,
      email: valid.email,
      phone: valid.phone,
    },
  };
}

export async function updateAccount(
  accountId: string,
  input: { name?: unknown; username?: unknown; email?: unknown; phone?: unknown; version?: unknown }
): Promise<SafeUserAccount> {
  const version = typeof input.version === 'string' ? input.version.trim() : '';
  if (!version) {
    throw new AppError(400, 'VERSION_REQUIRED', 'Please review changes before confirming.');
  }

  const valid = validateContactFields({ ...input, requireUsername: true });

  return withTransaction(async (tx) => {
    const existing = await findSafeAccountById(tx, accountId, true);
    if (!existing) {
      throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'User account not found.');
    }
    assertManageableRole(existing);

    if (computeAccountVersion(existing) !== version) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'This account changed since you reviewed it. Please review the latest details again.'
      );
    }

    const taken = await existsUsername(tx, valid.username!, accountId);
    if (taken) {
      throw new AppError(409, 'USERNAME_TAKEN', 'This username is already in use.', {
        fieldErrors: { username: 'This username is already in use.' },
      });
    }

    const updated = await updateManagedAccount(tx, accountId, {
      username: valid.username!,
      name: valid.name,
      email: valid.email,
      phone: valid.phone,
    });
    if (updated !== 1) {
      throw new AppError(409, 'UPDATE_CONFLICT', 'Account could not be updated.');
    }

    return {
      ...existing,
      username: valid.username!,
      name: valid.name,
      email: valid.email,
      phone: valid.phone,
    };
  });
}

export async function reviewAccountStatusChange(
  accountId: string,
  targetStatus: unknown
): Promise<ManagerReviewResult> {
  if (targetStatus !== 'Active' && targetStatus !== 'Inactive') {
    throw new AppError(400, 'INVALID_STATUS', 'Account status must be Active or Inactive.');
  }

  const existing = await findSafeAccountById(getPool(), accountId);
  if (!existing) {
    throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'User account not found.');
  }
  assertManageableRole(existing);

  if (existing.status === targetStatus) {
    throw new AppError(
      409,
      'STATUS_UNCHANGED',
      `Account is already ${targetStatus}.`
    );
  }

  const isDisabling = targetStatus === 'Inactive';
  return {
    type: 'accountStatus',
    targetId: existing.accountId,
    title: isDisabling ? 'Disable account?' : 'Enable account?',
    description: isDisabling
      ? 'This user will lose access immediately. Existing bookings and payment records will be preserved.'
      : 'This user will be able to sign in again with their existing account and history.',
    changes: [
      { field: 'account', label: 'Account', before: `${existing.name} · ${existing.username}`, after: `${existing.name} · ${existing.username}` },
      { field: 'role', label: 'Role', before: existing.role, after: existing.role },
      { field: 'status', label: 'Status', before: existing.status, after: targetStatus },
    ],
    version: computeAccountVersion(existing),
    payload: { status: targetStatus },
  };
}

export async function changeAccountStatus(
  accountId: string,
  input: { status?: unknown; version?: unknown }
): Promise<SafeUserAccount> {
  const targetStatus = input.status;
  if (targetStatus !== 'Active' && targetStatus !== 'Inactive') {
    throw new AppError(400, 'INVALID_STATUS', 'Account status must be Active or Inactive.');
  }
  const version = typeof input.version === 'string' ? input.version.trim() : '';
  if (!version) {
    throw new AppError(400, 'VERSION_REQUIRED', 'Please review the status change before confirming.');
  }

  return withTransaction(async (tx) => {
    const existing = await findSafeAccountById(tx, accountId, true);
    if (!existing) {
      throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'User account not found.');
    }
    assertManageableRole(existing);

    if (computeAccountVersion(existing) !== version) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'This account changed since you reviewed it. Please refresh and try again.'
      );
    }

    if (existing.status === targetStatus) {
      throw new AppError(409, 'STATUS_UNCHANGED', `Account is already ${targetStatus}.`);
    }

    const updated = await updateManagedAccountStatus(tx, accountId, targetStatus as UserStatus);
    if (updated !== 1) {
      throw new AppError(409, 'UPDATE_CONFLICT', 'Could not update account status.');
    }

    return {
      ...existing,
      status: targetStatus as UserStatus,
    };
  });
}
