import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/AppError.js';
import { getOwnProfile, updateOwnProfile } from '../services/profile.service.js';

const FORBIDDEN_PROFILE_KEYS = ['role', 'status', 'username', 'accountId', 'passwordHash'];

export async function getProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const profile = await getOwnProfile(req.user!.accountId);
    res.status(200).json(profile);
  } catch (err) {
    next(err);
  }
}

export async function updateProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    for (const key of FORBIDDEN_PROFILE_KEYS) {
      if (key in body) {
        throw new AppError(400, 'FORBIDDEN_FIELD', `Field "${key}" cannot be modified.`);
      }
    }
    const updated = await updateOwnProfile(req.user!.accountId, {
      name: body.name,
      email: body.email,
      phone: body.phone,
    });
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}
