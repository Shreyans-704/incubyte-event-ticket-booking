import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type Database from 'better-sqlite3';
import { setup, registerUser, auth, insertEvent, futureDate, pastDate } from './helpers';

describe('my bookings and cancellation', () => {
  let db: Database.Database;
  let app: ReturnType<typeof setup>['app'];
  beforeEach(() => { ({ db, app } = setup()); });
  afterEach(() => { db.close(); });

  const seats = (id: number) =>
    (db.prepare('SELECT seats_available FROM events WHERE id = ?').get(id) as any).seats_available;

  async function bookAs(token: string, eventId: number, tickets = 2) {
    const res = await request(app).post(`/api/events/${eventId}/book`).set(auth(token)).send({ tickets });
    expect(res.status).toBe(201);
    return res.body;
  }

  it('GET /api/bookings/me returns only my bookings, newest first', async () => {
    const a = await registerUser(app, { email: 'a@example.com' });
    const b = await registerUser(app, { email: 'b@example.com' });
    const e1 = insertEvent(db, { code: 'E-1' });
    const e2 = insertEvent(db, { code: 'E-2' });
    await bookAs(a.token, e1);
    await bookAs(b.token, e1);
    await bookAs(a.token, e2);
    const mine = await request(app).get('/api/bookings/me').set(auth(a.token));
    expect(mine.status).toBe(200);
    expect(mine.body).toHaveLength(2);
    expect(mine.body[0].eventId).toBe(e2);
    expect(mine.body.every((x: any) => x.userId === a.user.id)).toBe(true);
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });

  it('owner can cancel before the event starts and seats are returned', async () => {
    const { token } = await registerUser(app);
    const id = insertEvent(db, { seats_available: 10 });
    const booking = await bookAs(token, id, 4);
    expect(seats(id)).toBe(6);
    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');
    expect(seats(id)).toBe(10);
  });

  it('a booking cannot be cancelled twice and seats are returned only once', async () => {
    const { token } = await registerUser(app);
    const id = insertEvent(db, { seats_available: 10 });
    const booking = await bookAs(token, id, 4);
    await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(token));
    const again = await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(token));
    expect(again.status).toBe(409);
    expect(again.body.error).toMatch(/already/i);
    expect(seats(id)).toBe(10);
  });

  it('only the owner can cancel; another user gets 403 and nothing changes', async () => {
    const owner = await registerUser(app, { email: 'owner@example.com' });
    const other = await registerUser(app, { email: 'other@example.com' });
    const id = insertEvent(db, { seats_available: 10 });
    const booking = await bookAs(owner.token, id, 4);
    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(other.token));
    expect(res.status).toBe(403);
    expect(seats(id)).toBe(6);
    const mine = await request(app).get('/api/bookings/me').set(auth(owner.token));
    expect(mine.body[0].status).toBe('confirmed');
    expect((await request(app).post(`/api/bookings/${booking.id}/cancel`)).status).toBe(401);
  });

  it('cannot cancel once the event has started', async () => {
    const { token, user } = await registerUser(app);
    const id = insertEvent(db, { starts_at: pastDate(1), seats_available: 10 });
    const info = db.prepare(
      "INSERT INTO bookings (user_id, event_id, tickets, total_price_paise, status, created_at) VALUES (?, ?, 2, 99800, 'confirmed', ?)",
    ).run(user.id, id, new Date(Date.now() - 2 * 86400000).toISOString());
    const res = await request(app).post(`/api/bookings/${info.lastInsertRowid}/cancel`).set(auth(token));
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/started/i);
    expect(seats(id)).toBe(10);
  });

  it('cancelling a missing booking 404s', async () => {
    const { token } = await registerUser(app);
    expect((await request(app).post('/api/bookings/9999/cancel').set(auth(token))).status).toBe(404);
  });

  it('seats freed by a cancellation can be booked by someone else', async () => {
    const a = await registerUser(app, { email: 'a@example.com' });
    const b = await registerUser(app, { email: 'b@example.com' });
    const id = insertEvent(db, { seats_available: 2, starts_at: futureDate() });
    const booking = await bookAs(a.token, id, 2);
    expect((await request(app).post(`/api/events/${id}/book`).set(auth(b.token)).send({ tickets: 1 })).status).toBe(409);
    await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(a.token));
    expect((await request(app).post(`/api/events/${id}/book`).set(auth(b.token)).send({ tickets: 2 })).status).toBe(201);
    expect(seats(id)).toBe(0);
  });
});
