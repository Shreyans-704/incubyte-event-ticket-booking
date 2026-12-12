import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type Database from 'better-sqlite3';
import { setup, registerUser, createAdmin, auth, insertEvent } from './helpers';

describe('POST /api/events/:id/add-seats', () => {
  let db: Database.Database;
  let app: ReturnType<typeof setup>['app'];
  beforeEach(() => { ({ db, app } = setup()); });
  afterEach(() => { db.close(); });

  it('admin can add seats to an event', async () => {
    const admin = await createAdmin(db, app);
    const id = insertEvent(db, { seats_available: 5 });
    const res = await request(app).post(`/api/events/${id}/add-seats`).set(auth(admin.token)).send({ seats: 20 });
    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(25);
  });

  it('non-admin gets 403 and anonymous gets 401', async () => {
    const { token } = await registerUser(app);
    const id = insertEvent(db);
    expect((await request(app).post(`/api/events/${id}/add-seats`).set(auth(token)).send({ seats: 5 })).status).toBe(403);
    expect((await request(app).post(`/api/events/${id}/add-seats`).send({ seats: 5 })).status).toBe(401);
  });

  it('rejects invalid seat counts and missing events', async () => {
    const admin = await createAdmin(db, app);
    const id = insertEvent(db, { seats_available: 5 });
    for (const seats of [0, -2, 1.5, 'many']) {
      const res = await request(app).post(`/api/events/${id}/add-seats`).set(auth(admin.token)).send({ seats });
      expect(res.status).toBe(400);
    }
    expect((await request(app).post('/api/events/9999/add-seats').set(auth(admin.token)).send({ seats: 5 })).status).toBe(404);
    const row = db.prepare('SELECT seats_available FROM events WHERE id = ?').get(id) as any;
    expect(row.seats_available).toBe(5);
  });
});
