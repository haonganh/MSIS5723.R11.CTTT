import { Router } from 'express';
import {
  createBookingHandler,
  getMyBookingDetailsHandler,
  listMyBookingsHandler,
  previewCancellationHandler,
  quoteBookingHandler,
  submitCancellationHandler,
} from '../controllers/bookings.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

// Public quote calculation
router.post('/quote', quoteBookingHandler);

// Customer-only booking endpoints (/mine MUST be registered before /:id)
router.post('/', authenticate, authorize('Customer'), createBookingHandler);
router.get('/mine', authenticate, authorize('Customer'), listMyBookingsHandler);
router.get('/:id/cancellation/preview', authenticate, authorize('Customer'), previewCancellationHandler);
router.post('/:id/cancellation', authenticate, authorize('Customer'), submitCancellationHandler);
router.get('/:id', authenticate, authorize('Customer'), getMyBookingDetailsHandler);

export default router;
