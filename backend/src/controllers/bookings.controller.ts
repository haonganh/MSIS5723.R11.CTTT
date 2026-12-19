import type { NextFunction, Request, Response } from 'express';
import {
  createCustomerBooking,
  getCustomerBookingDetails,
  getCustomerBookings,
  quoteBooking,
} from '../services/bookings.service.js';
import {
  getCustomerCancellationPreview,
  submitCustomerCancellation,
} from '../services/cancellations.service.js';

export async function quoteBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const quote = await quoteBooking({
      courtCode: body.courtCode,
      startDateTime: body.startDateTime,
      endDateTime: body.endDateTime,
    });
    res.status(200).json(quote);
  } catch (err) {
    next(err);
  }
}

export async function createBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const created = await createCustomerBooking(req.user!.accountId, {
      courtCode: body.courtCode,
      startDateTime: body.startDateTime,
      endDateTime: body.endDateTime,
      expectedPrice: body.expectedPrice,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

export async function listMyBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bookings = await getCustomerBookings(req.user!.accountId);
    res.status(200).json({ bookings });
  } catch (err) {
    next(err);
  }
}

export async function getMyBookingDetailsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bookingId = String(req.params.id ?? '');
    const booking = await getCustomerBookingDetails(req.user!.accountId, bookingId);
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
}

export async function previewCancellationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bookingId = String(req.params.id ?? '');
    const preview = await getCustomerCancellationPreview(bookingId, req.user!.accountId);
    res.status(200).json(preview);
  } catch (err) {
    next(err);
  }
}

export async function submitCancellationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const bookingId = String(req.params.id ?? '');
    const result = await submitCustomerCancellation(bookingId, req.user!.accountId);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
