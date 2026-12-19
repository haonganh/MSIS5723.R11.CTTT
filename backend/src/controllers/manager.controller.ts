import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/AppError.js';
import {
  changeAccountStatus,
  createStaffAccount,
  getManageableAccountById,
  getManageableAccounts,
  reviewAccountEdit,
  reviewAccountStatusChange,
  updateAccount,
} from '../services/accounts.service.js';
import {
  changeCourtStatus,
  createCourt,
  getAllCourtsForManager,
  getCourtDetailsForManager,
  reviewCourtEdit,
  reviewCourtStatusChange,
  updateCourt,
} from '../services/courts.service.js';
import {
  createPriceRule,
  editPriceRule,
  getAllPriceRules,
  getPriceRuleById,
  reviewPriceRule,
} from '../services/pricing.service.js';
import { getManagerReports } from '../services/reports.service.js';

export async function getReportsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const report = await getManagerReports(req.query.days);
    res.status(200).json(report);
  } catch (err) {
    next(err);
  }
}

export async function listCourtsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const courts = await getAllCourtsForManager();
    res.status(200).json({ courts });
  } catch (err) {
    next(err);
  }
}

export async function getCourtHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const court = await getCourtDetailsForManager(String(req.params.code ?? ''));
    res.status(200).json(court);
  } catch (err) {
    next(err);
  }
}

export async function createCourtHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const created = await createCourt({
      courtCode: body.courtCode,
      name: body.name,
      openingTime: body.openingTime,
      closingTime: body.closingTime,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

export async function updateCourtHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = await updateCourt(String(req.params.code ?? ''), {
      name: body.name,
      openingTime: body.openingTime,
      closingTime: body.closingTime,
      version: body.version,
    });
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

export async function updateCourtStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = await changeCourtStatus(String(req.params.code ?? ''), {
      status: body.status,
      version: body.version,
    });
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

export async function listPricesHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rules = await getAllPriceRules();
    res.status(200).json({ rules });
  } catch (err) {
    next(err);
  }
}

export async function getPriceRuleHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rule = await getPriceRuleById(String(req.params.id ?? ''));
    res.status(200).json(rule);
  } catch (err) {
    next(err);
  }
}

export async function createPriceRuleHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const created = await createPriceRule({
      dayType: body.dayType,
      startTime: body.startTime,
      endTime: body.endTime,
      hourlyRate: body.hourlyRate,
      effectiveDate: body.effectiveDate,
      version: body.version,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

export async function updatePriceRuleHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = await editPriceRule(String(req.params.id ?? ''), {
      dayType: body.dayType,
      startTime: body.startTime,
      endTime: body.endTime,
      hourlyRate: body.hourlyRate,
      effectiveDate: body.effectiveDate,
      version: body.version,
    });
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

export async function listAccountsHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const accounts = await getManageableAccounts();
    res.status(200).json({ accounts });
  } catch (err) {
    next(err);
  }
}

export async function getAccountHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const account = await getManageableAccountById(String(req.params.id ?? ''));
    res.status(200).json(account);
  } catch (err) {
    next(err);
  }
}

export async function createStaffAccountHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    for (const key of ['role', 'status', 'accountId', 'passwordHash']) {
      if (key in body) {
        throw new AppError(400, 'FORBIDDEN_FIELD', `Field "${key}" cannot be specified when creating a staff account.`);
      }
    }
    const created = await createStaffAccount({
      name: body.name,
      username: body.username,
      email: body.email,
      phone: body.phone,
      password: body.password,
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
}

export async function updateAccountHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    for (const key of ['role', 'status', 'accountId', 'passwordHash']) {
      if (key in body) {
        throw new AppError(400, 'FORBIDDEN_FIELD', `Field "${key}" cannot be modified here.`);
      }
    }
    const updated = await updateAccount(String(req.params.id ?? ''), {
      name: body.name,
      username: body.username,
      email: body.email,
      phone: body.phone,
      version: body.version,
    });
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

export async function updateAccountStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated = await changeAccountStatus(String(req.params.id ?? ''), {
      status: body.status,
      version: body.version,
    });
    res.status(200).json(updated);
  } catch (err) {
    next(err);
  }
}

export async function reviewManagerActionHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const type = body.type;
    const targetId = typeof body.targetId === 'string' && body.targetId.trim() ? body.targetId.trim() : null;
    const payload = (typeof body.payload === 'object' && body.payload !== null
      ? body.payload
      : {}) as Record<string, unknown>;

    switch (type) {
      case 'courtEdit': {
        if (!targetId) throw new AppError(400, 'MISSING_TARGET', 'Court code is required.');
        const result = await reviewCourtEdit(targetId, {
          name: payload.name,
          openingTime: payload.openingTime,
          closingTime: payload.closingTime,
        });
        res.status(200).json(result);
        return;
      }
      case 'courtStatus': {
        if (!targetId) throw new AppError(400, 'MISSING_TARGET', 'Court code is required.');
        const result = await reviewCourtStatusChange(targetId, payload.status);
        res.status(200).json(result);
        return;
      }
      case 'priceRule': {
        const result = await reviewPriceRule(targetId, {
          dayType: payload.dayType,
          startTime: payload.startTime,
          endTime: payload.endTime,
          hourlyRate: payload.hourlyRate,
          effectiveDate: payload.effectiveDate,
        });
        res.status(200).json(result);
        return;
      }
      case 'accountEdit': {
        if (!targetId) throw new AppError(400, 'MISSING_TARGET', 'Account ID is required.');
        const result = await reviewAccountEdit(targetId, {
          name: payload.name,
          username: payload.username,
          email: payload.email,
          phone: payload.phone,
        });
        res.status(200).json(result);
        return;
      }
      case 'accountStatus': {
        if (!targetId) throw new AppError(400, 'MISSING_TARGET', 'Account ID is required.');
        const result = await reviewAccountStatusChange(targetId, payload.status);
        res.status(200).json(result);
        return;
      }
      default:
        throw new AppError(
          400,
          'INVALID_REVIEW_TYPE',
          'Review type must be courtEdit, courtStatus, priceRule, accountEdit, or accountStatus.'
        );
    }
  } catch (err) {
    next(err);
  }
}
