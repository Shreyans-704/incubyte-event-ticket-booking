import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type Database from 'better-sqlite3';
import { setup, registerUser, auth, insertEvent, futureDate, pastDate } from './helpers';

describe('POST /api/events/:id/book', () => {
  let db: Database.Database;
  let app: ReturnType<typeof setup>['app'];
  beforeEach(() => { ({ db, app } = setup()); });
  afterEach(() => { db.close(); });

  const seats = (id: number) =>
    (db.prepare('SELECT seats_available FROM events WHERE id = ?').get(id) as any).seats_available;

  it('books tickets, stores total price at booking time and reduces seats', async () => {
    const { token, user } = await registerUser(app);
    const id = insertEvent(db, { price_paise: 49950, seats_available: 10 });
    const res = await request(app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets: 3 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      userId: user.id, eventId: id, tickets: 3, totalPrice: 1498.5, status: 'confirmed',
    });
    expect(res.body.bookingDateTime).toBeTypeOf('string');
    expect(seats(id)).toBe(7);
    // Price changes later must not rewrite an existing booking's total.
    db.prepare('UPDATE events SET price_paise = 100 WHERE id = ?').run(id);
    const mine = await request(app).get('/api/bookings/me').set(auth(token));
    expect(mine.body[0].totalPrice).toBe(1498.5);
  });

  it('requires authentication', async () => {
    const id = insertEvent(db);
    expect((await request(app).post(`/api/events/${id}/book`).send({ tickets: 1 })).status).toBe(401);
  });

  it('404s for a missing event', async () => {
    const { token } = await registerUser(app);
    const res = await request(app).post('/api/events/9999/book').set(auth(token)).send({ tickets: 1 });
    expect(res.status).toBe(404);
  });

  it('rejects invalid ticket counts with no seat change', async () => {
    const { token } = await registerUser(app);
    const id = insertEvent(db, { seats_available: 10 });
    for (const tickets of [0, -1, 1.5, 'two', null, undefined]) {
      const res = await request(app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets });
      expect(res.status).toBe(400);
      expect(seats(id)).toBe(10);
    }
    expect(db.prepare('SELECT COUNT(*) AS n FROM bookings').get()).toEqual({ n: 0 });
  });

  it('rejects booking more tickets than seats available, with no seat change', async () => {
    const { token } = await registerUser(app);
    const id = insertEvent(db, { seats_available: 2 });
    const res = await request(app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets: 3 });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/seat/i);
    expect(seats(id)).toBe(2);
  });

  it('allows booking exactly the remaining seats, then the event is sold out', async () => {
    const { token } = await registerUser(app);
    const id = insertEvent(db, { seats_available: 2 });
    expect((await request(app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets: 2 })).status).toBe(201);
    expect(seats(id)).toBe(0);
    const res = await request(app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets: 1 });
    expect(res.status).toBe(409);
    expect(seats(id)).toBe(0); // never negative
  });

  it('rejects booking an event that has already started', async () => {
    const { token } = await registerUser(app);
    const id = insertEvent(db, { starts_at: pastDate(1), seats_available: 50 });
    const res = await request(app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/started|past/i);
    expect(seats(id)).toBe(50);
  });

  it('two users cannot oversell the last seats', async () => {
    const a = await registerUser(app, { email: 'a@example.com' });
    const b = await registerUser(app, { email: 'b@example.com' });
    const id = insertEvent(db, { seats_available: 3, starts_at: futureDate() });
    const first = await request(app).post(`/api/events/${id}/book`).set(auth(a.token)).send({ tickets: 2 });
    const second = await request(app).post(`/api/events/${id}/book`).set(auth(b.token)).send({ tickets: 2 });
    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
    expect(seats(id)).toBe(1);
  });
});
