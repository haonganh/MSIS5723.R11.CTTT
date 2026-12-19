import { Router } from 'express';
import {
  createCourtHandler,
  createPriceRuleHandler,
  createStaffAccountHandler,
  getAccountHandler,
  getCourtHandler,
  getPriceRuleHandler,
  getReportsHandler,
  listAccountsHandler,
  listCourtsHandler,
  listPricesHandler,
  reviewManagerActionHandler,
  updateAccountHandler,
  updateAccountStatusHandler,
  updateCourtHandler,
  updateCourtStatusHandler,
  updatePriceRuleHandler,
} from '../controllers/manager.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

router.use(authenticate, authorize('Manager'));

router.get('/reports', getReportsHandler);
router.post('/review', reviewManagerActionHandler);

router.get('/courts', listCourtsHandler);
router.post('/courts', createCourtHandler);
router.get('/courts/:code', getCourtHandler);
router.patch('/courts/:code/status', updateCourtStatusHandler);
router.patch('/courts/:code', updateCourtHandler);

router.get('/prices', listPricesHandler);
router.post('/prices', createPriceRuleHandler);
router.get('/prices/:id', getPriceRuleHandler);
router.patch('/prices/:id', updatePriceRuleHandler);

router.get('/accounts', listAccountsHandler);
router.post('/accounts/staff', createStaffAccountHandler);
router.get('/accounts/:id', getAccountHandler);
router.patch('/accounts/:id/status', updateAccountStatusHandler);
router.patch('/accounts/:id', updateAccountHandler);

export default router;
