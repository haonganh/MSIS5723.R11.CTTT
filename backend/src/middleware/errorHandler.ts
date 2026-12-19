import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/AppError.js';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      code: err.code,
      message: err.message,
      ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  // Handle SQL Server constraint/duplicate errors cleanly without leaking internal SQL details
  if (typeof err === 'object' && err !== null && 'number' in err) {
    const sqlErr = err as { number?: number };
    if (sqlErr.number === 2627 || sqlErr.number === 2601) {
      res.status(409).json({
        code: 'CONFLICT',
        message: 'A conflicting record already exists.',
      });
      return;
    }
    if (sqlErr.number === 547) {
      res.status(409).json({
        code: 'CONSTRAINT_VIOLATION',
        message: 'This operation violates a data integrity rule.',
      });
      return;
    }
  }

  // Handle malformed JSON body
  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json({
      code: 'INVALID_JSON',
      message: 'Malformed JSON request body.',
    });
    return;
  }

  // Log only safe error summary (never credentials, connection strings, or JWTs)
  const safeMessage = err instanceof Error ? err.message : 'Unknown internal error';
  console.error('[API Error]', safeMessage);

  res.status(500).json({
    code: 'INTERNAL_ERROR',
    message: 'An unexpected server error occurred. Please try again.',
  });
}
