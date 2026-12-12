import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { parseOr400 } from '../utils/validate';
import { badRequest, conflict, notFound } from '../utils/httpError';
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

const eventUpdateSchema = z.object({
  eventCode: z.string().trim().min(1).max(50).optional(),
  code: z.string().trim().min(1).max(50).optional(),
  name: z.string().trim().min(1).max(200).optional(),
  venue: z.string().trim().min(1).max(200).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  dateTime: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'dateTime must be a valid date/time').optional(),
  ticketPrice: z.number().min(0, 'Ticket price cannot be negative').optional(),
  seatsAvailable: z.number().int('Seats must be a whole number').min(0, 'Seats cannot be negative').optional(),
});

const searchQuerySchema = z.object({
  name: z.string().trim().max(200).optional(),
  venue: z.string().trim().max(200).optional(),
  category: z.string().trim().max(100).optional(),
  dateFrom: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'dateFrom must be a valid date').optional(),
  dateTo: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'dateTo must be a valid date').optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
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

  // GET /api/events/search?name=&venue=&category=&dateFrom=&dateTo=&minPrice=&maxPrice=
  // Unlike the dashboard list, search looks at every event, so a started
  // event can still be found (its Book button is disabled in the UI and
  // the booking endpoint rejects it).
  router.get('/search', (req: Request, res: Response, next: NextFunction) => {
    try {
      const q = parseOr400(searchQuerySchema, req.query);
      if (q.minPrice !== undefined && q.maxPrice !== undefined && q.minPrice > q.maxPrice) {
        throw badRequest('minPrice cannot be greater than maxPrice');
      }
      if (q.dateFrom && q.dateTo && q.dateFrom > q.dateTo) {
        throw badRequest('dateFrom cannot be after dateTo');
      }
      const where: string[] = [];
      const params: Record<string, unknown> = {};
      // LIKE with %...% gives the partial, case-insensitive match users
      // expect from a search box (SQLite LIKE is case-insensitive for ASCII).
      if (q.name) { where.push('name LIKE @name'); params.name = `%${q.name}%`; }
      if (q.venue) { where.push('venue LIKE @venue'); params.venue = `%${q.venue}%`; }
      if (q.category) { where.push('category LIKE @category'); params.category = `%${q.category}%`; }
      if (q.dateFrom) { where.push('starts_at >= @dateFrom'); params.dateFrom = new Date(q.dateFrom).toISOString(); }
      if (q.dateTo) { where.push('starts_at <= @dateTo'); params.dateTo = new Date(q.dateTo).toISOString(); }
      if (q.minPrice !== undefined) { where.push('price_paise >= @minPrice'); params.minPrice = Math.round(q.minPrice * 100); }
      if (q.maxPrice !== undefined) { where.push('price_paise <= @maxPrice'); params.maxPrice = Math.round(q.maxPrice * 100); }
      const sql = `SELECT * FROM events ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY starts_at ASC`;
      const rows = db.prepare(sql).all(params) as EventRow[];
      res.json(rows.map(serializeEvent));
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

  const getEventOr404 = (rawId: string): EventRow => {
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) throw notFound('Event not found');
    const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    if (!row) throw notFound('Event not found');
    return row;
  };

  // PUT /api/events/:id (admin) - partial update; omitted fields keep
  // their current values, so the admin form can send only what changed.
  router.put('/:id', ...adminOnly, (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = getEventOr404(req.params.id);
      const input = parseOr400(eventUpdateSchema, req.body);
      const code = input.eventCode || input.code || existing.code;
      if (code !== existing.code) {
        const duplicate = db.prepare('SELECT id FROM events WHERE code = ? AND id != ?').get(code, existing.id);
        if (duplicate) throw conflict(`Event code "${code}" is already in use. Please choose a different code.`);
      }
      db.prepare(
        `UPDATE events SET code = ?, name = ?, venue = ?, category = ?,
         starts_at = ?, price_paise = ?, seats_available = ? WHERE id = ?`,
      ).run(
        code,
        input.name ?? existing.name,
        input.venue ?? existing.venue,
        input.category ?? existing.category,
        input.dateTime ? new Date(input.dateTime).toISOString() : existing.starts_at,
        input.ticketPrice !== undefined ? Math.round(input.ticketPrice * 100) : existing.price_paise,
        input.seatsAvailable ?? existing.seats_available,
        existing.id,
      );
      const row = db.prepare('SELECT * FROM events WHERE id = ?').get(existing.id) as EventRow;
      res.json(serializeEvent(row));
    } catch (err) {
      next(err);
    }
  });

  // DELETE /api/events/:id (admin)
  router.delete('/:id', ...adminOnly, (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = getEventOr404(req.params.id);
      // Deleting an event people hold confirmed tickets for would silently
      // erase their bookings, so refuse and let the admin sort it out first.
      const confirmed = db
        .prepare("SELECT COUNT(*) AS n FROM bookings WHERE event_id = ? AND status = 'confirmed'")
        .get(existing.id) as { n: number };
      if (confirmed.n > 0) {
        throw conflict('This event has confirmed bookings and cannot be deleted.');
      }
      db.prepare('DELETE FROM events WHERE id = ?').run(existing.id);
      res.json({ message: 'Event deleted' });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/events/:id/add-seats (admin)
  router.post('/:id/add-seats', ...adminOnly, (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = getEventOr404(req.params.id);
      const { seats } = parseOr400(
        z.object({
          seats: z.number({ invalid_type_error: 'Seats must be a whole number' })
            .int('Seats must be a whole number')
            .min(1, 'You must add at least 1 seat'),
        }),
        req.body,
      );
      db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?')
        .run(seats, existing.id);
      const row = db.prepare('SELECT * FROM events WHERE id = ?').get(existing.id) as EventRow;
      res.json(serializeEvent(row));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
