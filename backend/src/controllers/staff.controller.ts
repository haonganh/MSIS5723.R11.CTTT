import type { NextFunction, Request, Response } from 'express';
import {
  completeBooking,
  confirmBooking,
  getStaffBookingById,
  getStaffBookingsList,
  getStaffOverview,
  recordCustomerArrival,
  rejectBooking,
} from '../services/bookings.service.js';
import {
  getStaffCancellationById,
  getStaffCancellationQueue,
  processStaffCancellationDecision,
} from '../services/cancellations.service.js';
import {
  getBookingPaymentDetails,
  recordNewPayment,
  updateExistingPaymentStatus,
} from '../services/payments.service.js';
import { getAllCourtsForManager } from '../services/courts.service.js';

export async function getStaffOverviewHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const overview = await getStaffOverview();
    res.status(200).json(overview);
  } catch (err) {
    next(err);
  }
}

export async function listStaffBookingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [bookings, courts] = await Promise.all([
      getStaffBookingsList({
        date: req.query.date,
        courtCode: req.query.courtCode,
        status: req.query.status,
        q: req.query.q,
      }),
      getAllCourtsForManager(),
    ]);
    res.status(200).json({ bookings, courts });
  } catch (err) {
    next(err);
  }
}

export async function getStaffBookingDetailsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const booking = await getStaffBookingById(String(req.params.id ?? ''));
    res.status(200).json(booking);
  } catch (err) {
    next(err);
  }
}

export async function confirmBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await confirmBooking(String(req.params.id ?? ''));
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function rejectBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await rejectBooking(String(req.params.id ?? ''));
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function recordArrivalHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await recordCustomerArrival(String(req.params.id ?? ''));
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function completeBookingHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await completeBooking(String(req.params.id ?? ''));
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function listCancellationsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const requests = await getStaffCancellationQueue();
    res.status(200).json({ requests });
  } catch (err) {
    next(err);
  }
}

export async function getCancellationDetailsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const item = await getStaffCancellationById(String(req.params.id ?? ''));
    res.status(200).json(item);
  } catch (err) {
    next(err);
  }
}

export async function decideCancellationHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = await processStaffCancellationDecision(String(req.params.id ?? ''), {
      decision: body.decision,
      reason: body.reason,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getPaymentDetailsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const details = await getBookingPaymentDetails(String(req.params.id ?? ''));
    res.status(200).json(details);
  } catch (err) {
    next(err);
  }
}

export async function recordPaymentHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const created = await recordNewPayment(String(req.params.id ?? ''), req.user!.accountId, {
      method: body.method,
      amount: body.amount,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

export async function updatePaymentStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = await updateExistingPaymentStatus(String(req.params.id ?? ''), {
      paymentId: body.paymentId,
      amount: body.amount,
      method: body.method,
      paidAt: body.paidAt,
      status: body.status,
    });
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}
