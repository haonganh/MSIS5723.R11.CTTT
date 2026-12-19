import { Router } from 'express';
import { getHomeHandler } from '../controllers/courts.controller.js';
import authRoutes from './auth.routes.js';
import profileRoutes from './profile.routes.js';
import courtsRoutes from './courts.routes.js';
import bookingsRoutes from './bookings.routes.js';
import staffRoutes from './staff.routes.js';
import managerRoutes from './manager.routes.js';

const router = Router();

router.get('/home', getHomeHandler);
router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/courts', courtsRoutes);
router.use('/bookings', bookingsRoutes);
router.use('/staff', staffRoutes);
router.use('/manager', managerRoutes);

export default router;
