import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getPool } from '../config/db.js';
import { AppError } from '../lib/AppError.js';
import { findSafeAccountById } from '../repositories/accounts.repository.js';

export const SESSION_COOKIE_NAME = 'rc_session';

export interface JwtSessionPayload {
  sub: string;
}

export function isSecureCookie(): boolean {
  return env.NODE_ENV === 'production' && env.APP_ORIGIN.startsWith('https://');
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecureCookie(),
    path: '/',
  });
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    if (!token) {
      next(new AppError(401, 'UNAUTHORIZED', 'Please sign in to continue.'));
      return;
    }

    let decoded: JwtSessionPayload;
    try {
      const verified = jwt.verify(token, env.JWT_SECRET);
      if (typeof verified !== 'object' || verified === null || typeof verified.sub !== 'string') {
        throw new Error('Malformed token');
      }
      decoded = { sub: verified.sub };
    } catch {
      clearSessionCookie(res);
      next(new AppError(401, 'SESSION_INVALID', 'Your session has expired. Please sign in again.'));
      return;
    }

    // Always reload live role and status from SQL Server on every protected request
    const account = await findSafeAccountById(getPool(), decoded.sub);
    if (!account) {
      clearSessionCookie(res);
      next(new AppError(401, 'SESSION_INVALID', 'Account no longer exists.'));
      return;
    }

    if (account.status !== 'Active') {
      clearSessionCookie(res);
      next(new AppError(401, 'ACCOUNT_INACTIVE', 'Your account has been disabled.'));
      return;
    }

    req.user = {
      accountId: account.accountId,
      username: account.username,
      name: account.name,
      role: account.role,
      status: account.status,
    };
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Verifies the origin of state-changing requests (POST/PATCH/PUT/DELETE)
 * to mitigate cross-site request forgery when cookies are used.
 */
export function verifyWriteOrigin(req: Request, _res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }

  const origin = req.get('origin');
  if (origin && origin !== env.APP_ORIGIN) {
    next(new AppError(403, 'INVALID_ORIGIN', 'Request origin is not permitted.'));
    return;
  }

  if (!origin) {
    const referer = req.get('referer');
    if (referer && !referer.startsWith(`${env.APP_ORIGIN}/`) && referer !== env.APP_ORIGIN) {
      next(new AppError(403, 'INVALID_ORIGIN', 'Request referer is not permitted.'));
      return;
    }
    const fetchSite = req.get('sec-fetch-site')?.toLowerCase();
    if (fetchSite === 'cross-site') {
      next(new AppError(403, 'INVALID_ORIGIN', 'Cross-site write requests are not permitted.'));
      return;
    }
  }

  next();
}
