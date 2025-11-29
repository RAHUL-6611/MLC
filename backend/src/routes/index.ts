import { Express } from 'express';
import { authRouter } from './auth';
import { executionRouter } from './execution';
import { snippetsRouter } from './snippets';
import rateLimit from 'express-rate-limit';

const apiLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '30'),
  message: 'Too many requests, please try again later.',
});

export function setupRoutes(app: Express) {
  app.use('/api/auth', authRouter);
  app.use('/api/execute', apiLimiter, executionRouter);
  app.use('/api/snippets', snippetsRouter);
}


