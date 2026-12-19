import { Router } from 'express';
import {
  completeBookingHandler,
  confirmBookingHandler,
  decideCancellationHandler,
  getCancellationDetailsHandler,
  getPaymentDetailsHandler,
  getStaffBookingDetailsHandler,
  getStaffOverviewHandler,
  listCancellationsHandler,
  listStaffBookingsHandler,
  recordArrivalHandler,
  recordPaymentHandler,
  rejectBookingHandler,
  updatePaymentStatusHandler,
} from '../controllers/staff.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

router.use(authenticate, authorize('Reception Staff'));

router.get('/overview', getStaffOverviewHandler);
router.get('/bookings', listStaffBookingsHandler);
router.get('/bookings/:id', getStaffBookingDetailsHandler);
router.post('/bookings/:id/confirm', confirmBookingHandler);
router.post('/bookings/:id/reject', rejectBookingHandler);
router.post('/bookings/:id/arrival', recordArrivalHandler);
router.post('/bookings/:id/complete', completeBookingHandler);

router.get('/bookings/:id/payment', getPaymentDetailsHandler);
router.post('/bookings/:id/payment', recordPaymentHandler);
router.patch('/bookings/:id/payment/status', updatePaymentStatusHandler);

router.get('/cancellations', listCancellationsHandler);
router.get('/cancellations/:id', getCancellationDetailsHandler);
router.post('/cancellations/:id/decision', decideCancellationHandler);

export default router;
