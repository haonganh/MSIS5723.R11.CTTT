import { Router } from 'express';
import {
  getProfileHandler,
  updateProfileHandler,
} from '../controllers/profile.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

router.use(authenticate, authorize('Customer'));
router.get('/', getProfileHandler);
router.patch('/', updateProfileHandler);

export default router;
