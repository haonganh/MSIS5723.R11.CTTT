import { Router } from 'express';
import { getCourtAvailabilityHandler } from '../controllers/courts.controller.js';

const router = Router();

router.get('/availability', getCourtAvailabilityHandler);

export default router;
