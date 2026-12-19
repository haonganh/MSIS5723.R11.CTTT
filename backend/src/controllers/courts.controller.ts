import type { NextFunction, Request, Response } from 'express';
import { getCourtAvailability, getHomeSummary } from '../services/courts.service.js';

export async function getHomeHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const summary = await getHomeSummary();
    res.status(200).json(summary);
  } catch (err) {
    next(err);
  }
}

export async function getCourtAvailabilityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dateParam = typeof req.query.date === 'string' ? req.query.date : undefined;
    const availability = await getCourtAvailability(dateParam);
    res.status(200).json(availability);
  } catch (err) {
    next(err);
  }
}
