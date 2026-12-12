import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { parseOr400 } from '../utils/validate';
import { conflict } from '../utils/httpError';
import { requireAuth, requireAdmin } from '../middleware/auth';

export interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  starts_at: string;
  price_paise: number;
  seats_available: number;
}

/** API shape for an event. Price leaves the API in rupees. */
export function serializeEvent(row: EventRow) {
  return {
    id: row.id,
    eventCode: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.starts_at,
    ticketPrice: row.price_paise / 100,
    seatsAvailable: row.seats_available,
  };
}

const eventInputSchema = z.object({
  // Accept both eventCode (what the API returns) and code (short alias).
  eventCode: z.string().trim().min(1).max(50).optional(),
  code: z.string().trim().min(1).max(50).optional(),
  name: z.string().trim().min(1, 'Event name is required').max(200),
  venue: z.string().trim().min(1, 'Venue is required').max(200),
  category: z.string().trim().min(1, 'Category is required').max(100),
  dateTime: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'dateTime must be a valid date/time'),
  ticketPrice: z.number().min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z.number().int('Seats must be a whole number').min(0, 'Seats cannot be negative'),
}).refine((v) => Boolean(v.eventCode || v.code), {
  message: 'eventCode is required',
  path: ['eventCode'],
});

export function eventsRouter(db: Database.Database) {
  const router = Router();
  const adminOnly = [requireAuth(db), requireAdmin];

  // POST /api/events (admin)
  router.post('/', ...adminOnly, (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = parseOr400(eventInputSchema, req.body);
      const code = (input.eventCode || input.code) as string;
      // The event code is the public identifier people quote, so it must be
      // unique. Check first for a clear message; the DB UNIQUE constraint
      // is the backstop if two admins race.
      const duplicate = db.prepare('SELECT id FROM events WHERE code = ?').get(code);
      if (duplicate) throw conflict(`Event code "${code}" is already in use. Please choose a different code.`);
      const info = db
        .prepare(
          `INSERT INTO events (code, name, venue, category, starts_at, price_paise, seats_available)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          code,
          input.name,
          input.venue,
          input.category,
          new Date(input.dateTime).toISOString(),
          Math.round(input.ticketPrice * 100),
          input.seatsAvailable,
        );
      const row = db.prepare('SELECT * FROM events WHERE id = ?').get(info.lastInsertRowid) as EventRow;
      res.status(201).json(serializeEvent(row));
    } catch (err) {
      next(err);
    }
  });

  // GET /api/events - upcoming events only, soonest first.
  router.get('/', (_req: Request, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC')
      .all(new Date().toISOString()) as EventRow[];
    res.json(rows.map(serializeEvent));
  });

  return router;
}
