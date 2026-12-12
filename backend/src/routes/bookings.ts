import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { parseOr400 } from '../utils/validate';
import { conflict, forbidden, notFound } from '../utils/httpError';
import { requireAuth } from '../middleware/auth';
import { EventRow, serializeEvent } from './events';

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price_paise: number;
  status: 'confirmed' | 'cancelled';
  created_at: string;
}

function serializeBooking(db: Database.Database, row: BookingRow) {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(row.event_id) as EventRow | undefined;
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    event: event ? serializeEvent(event) : null,
    tickets: row.tickets,
    // Stored at booking time, so later price edits never change what
    // this customer actually paid.
    totalPrice: row.total_price_paise / 100,
    bookingDateTime: row.created_at,
    status: row.status,
  };
}

const bookSchema = z.object({
  tickets: z.number({ invalid_type_error: 'Tickets must be a whole number' })
    .int('Tickets must be a whole number')
    .min(1, 'You must book at least 1 ticket'),
});

export function bookingsRouter(db: Database.Database) {
  const router = Router();

  // POST /api/events/:id/book
  // Mounted under /api/events, so req.params.id is the event id.
  router.post('/:id/book', requireAuth(db), (req: Request, res: Response, next: NextFunction) => {
    try {
      const { tickets } = parseOr400(bookSchema, req.body);
      const eventId = Number(req.params.id);
      if (!Number.isInteger(eventId) || eventId <= 0) throw notFound('Event not found');

      // Why a transaction: checking seats, reducing seats and inserting
      // the booking must succeed or fail together. Without it, two people
      // booking the last seats at the same moment could both pass the
      // seat check and oversell the event. If any rule below throws,
      // better-sqlite3 rolls everything back, so seats never change on a
      // rejected booking.
      const book = db.transaction((): BookingRow => {
        const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId) as EventRow | undefined;
        if (!event) throw notFound('Event not found');
        if (new Date(event.starts_at).getTime() <= Date.now()) {
          throw conflict('This event has already started, so tickets can no longer be booked.');
        }
        if (tickets > event.seats_available) {
          throw conflict(
            event.seats_available === 0
              ? 'This event is sold out.'
              : `Only ${event.seats_available} seat(s) are available for this event.`,
          );
        }
        db.prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ?')
          .run(tickets, eventId);
        const info = db
          .prepare(
            `INSERT INTO bookings (user_id, event_id, tickets, total_price_paise, status, created_at)
             VALUES (?, ?, ?, ?, 'confirmed', ?)`,
          )
          .run(req.user!.id, eventId, tickets, event.price_paise * tickets, new Date().toISOString());
        return db.prepare('SELECT * FROM bookings WHERE id = ?').get(info.lastInsertRowid) as BookingRow;
      });

      res.status(201).json(serializeBooking(db, book()));
    } catch (err) {
      next(err);
    }
  });

  return router;
}

export function myBookingsRouter(db: Database.Database) {
  const router = Router();

  // GET /api/bookings/me - only the logged-in user's own bookings.
  // One JOIN instead of a query per booking to fetch its event (N+1).
  router.get('/me', requireAuth(db), (req: Request, res: Response) => {
    const rows = db
      .prepare(
        `SELECT b.*, e.code AS ev_code, e.name AS ev_name, e.venue AS ev_venue,
                e.category AS ev_category, e.starts_at AS ev_starts_at,
                e.price_paise AS ev_price_paise, e.seats_available AS ev_seats_available
         FROM bookings b JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ? ORDER BY b.created_at DESC, b.id DESC`,
      )
      .all(req.user!.id) as Array<BookingRow & Record<string, unknown>>;
    res.json(rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      event: serializeEvent({
        id: row.event_id,
        code: row.ev_code as string,
        name: row.ev_name as string,
        venue: row.ev_venue as string,
        category: row.ev_category as string,
        starts_at: row.ev_starts_at as string,
        price_paise: row.ev_price_paise as number,
        seats_available: row.ev_seats_available as number,
      }),
      tickets: row.tickets,
      totalPrice: row.total_price_paise / 100,
      bookingDateTime: row.created_at,
      status: row.status,
    })));
  });

  // POST /api/bookings/:id/cancel - owner only, before the event starts.
  router.post('/:id/cancel', requireAuth(db), (req: Request, res: Response, next: NextFunction) => {
    try {
      const bookingId = Number(req.params.id);
      if (!Number.isInteger(bookingId) || bookingId <= 0) throw notFound('Booking not found');

      // Same transaction reasoning as booking: marking the booking
      // cancelled and returning its seats must happen together, and the
      // status check inside the transaction is what stops a double
      // cancel from returning the seats twice.
      const cancel = db.transaction((): BookingRow => {
        const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow | undefined;
        if (!booking) throw notFound('Booking not found');
        if (booking.user_id !== req.user!.id) {
          throw forbidden('You can only cancel your own bookings.');
        }
        if (booking.status === 'cancelled') {
          throw conflict('This booking has already been cancelled.');
        }
        const event = db.prepare('SELECT * FROM events WHERE id = ?').get(booking.event_id) as EventRow | undefined;
        if (event && new Date(event.starts_at).getTime() <= Date.now()) {
          throw conflict('This event has already started, so the booking can no longer be cancelled.');
        }
        db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
        db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?')
          .run(booking.tickets, booking.event_id);
        return db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId) as BookingRow;
      });

      res.json(serializeBooking(db, cancel()));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
