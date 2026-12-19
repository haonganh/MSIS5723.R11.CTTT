import express from 'express';
import cookieParser from 'cookie-parser';
import apiRoutes from './routes/index.js';
import { verifyWriteOrigin } from './middleware/authenticate.js';
import { errorHandler } from './middleware/errorHandler.js';
import { AppError } from './lib/AppError.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());
  app.use(verifyWriteOrigin);

  app.use('/api', apiRoutes);

  app.use('/api', (_req, _res, next) => {
    next(new AppError(404, 'NOT_FOUND', 'API endpoint not found.'));
  });

  app.use(errorHandler);
  return app;
}
