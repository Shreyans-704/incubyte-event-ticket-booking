import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import type Database from 'better-sqlite3';
import { HttpError } from './utils/httpError';
import { authRouter } from './routes/auth';
import { eventsRouter } from './routes/events';
import { bookingsRouter, myBookingsRouter } from './routes/bookings';

export function createApp(db: Database.Database) {
  const app = express();
  app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
  app.use(express.json());
  app.locals.db = db;

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter(db));
  app.use('/api/events', eventsRouter(db));
  app.use('/api/events', bookingsRouter(db));
  app.use('/api/bookings', myBookingsRouter(db));

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // Central error handler: every error leaves the API as { error: string }.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message });
    }
    if (err instanceof SyntaxError) {
      return res.status(400).json({ error: 'Invalid JSON in request body' });
    }
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
