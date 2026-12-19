import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/AppError.js';
import {
  SESSION_COOKIE_NAME,
  clearSessionCookie,
  isSecureCookie,
} from '../middleware/authenticate.js';
import {
  SESSION_MAX_AGE_MS,
  loginAccount,
  registerCustomer,
} from '../services/auth.service.js';

const FORBIDDEN_REGISTER_KEYS = ['role', 'status', 'accountId', 'passwordHash'];

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    for (const key of FORBIDDEN_REGISTER_KEYS) {
      if (key in body) {
        throw new AppError(400, 'FORBIDDEN_FIELD', `Field "${key}" cannot be supplied during registration.`);
      }
    }
    const created = await registerCustomer({
      name: body.name,
      username: body.username,
      email: body.email,
      phone: body.phone,
      password: body.password,
    });
    res.status(201).json({
      accountId: created.accountId,
      username: created.username,
      name: created.name,
      role: created.role,
    });
  } catch (err) {
    next(err);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const { token, user } = await loginAccount({
      username: body.username,
      password: body.password,
    });

    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecureCookie(),
      maxAge: SESSION_MAX_AGE_MS,
      path: '/',
    });

    res.status(200).json(user);
  } catch (err) {
    next(err);
  }
}

export function meHandler(req: Request, res: Response): void {
  res.status(200).json(req.user);
}

export function logoutHandler(_req: Request, res: Response): void {
  clearSessionCookie(res);
  res.status(200).json({ message: 'Signed out.' });
}
