import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type Database from 'better-sqlite3';
import { setup, registerUser, createAdmin, auth, insertEvent, futureDate } from './helpers';

describe('events: admin update and delete', () => {
  let db: Database.Database;
  let app: ReturnType<typeof setup>['app'];
  beforeEach(() => { ({ db, app } = setup()); });
  afterEach(() => { db.close(); });

  it('admin can update event fields', async () => {
    const admin = await createAdmin(db, app);
    const id = insertEvent(db);
    const res = await request(app).put(`/api/events/${id}`).set(auth(admin.token))
      .send({ name: 'Renamed Fest', ticketPrice: 750, venue: 'New Venue' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, name: 'Renamed Fest', ticketPrice: 750, venue: 'New Venue', eventCode: 'EVT-001' });
  });

  it('rejects updating to a code another event already uses, but keeping own code is fine', async () => {
    const admin = await createAdmin(db, app);
    const id = insertEvent(db, { code: 'EVT-001' });
    insertEvent(db, { code: 'EVT-002' });
    const clash = await request(app).put(`/api/events/${id}`).set(auth(admin.token)).send({ eventCode: 'EVT-002' });
    expect(clash.status).toBe(409);
    expect(clash.body.error).toMatch(/EVT-002/);
    const own = await request(app).put(`/api/events/${id}`).set(auth(admin.token))
      .send({ eventCode: 'EVT-001', name: 'Same Code New Name' });
    expect(own.status).toBe(200);
  });

  it('update validates input and 404s for a missing event', async () => {
    const admin = await createAdmin(db, app);
    const id = insertEvent(db);
    expect((await request(app).put(`/api/events/${id}`).set(auth(admin.token)).send({ seatsAvailable: -3 })).status).toBe(400);
    expect((await request(app).put(`/api/events/${id}`).set(auth(admin.token)).send({ dateTime: 'junk' })).status).toBe(400);
    expect((await request(app).put('/api/events/9999').set(auth(admin.token)).send({ name: 'X' })).status).toBe(404);
    expect((await request(app).put('/api/events/abc').set(auth(admin.token)).send({ name: 'X' })).status).toBe(404);
  });

  it('non-admin cannot update or delete (403), anonymous gets 401', async () => {
    const { token } = await registerUser(app);
    const id = insertEvent(db);
    expect((await request(app).put(`/api/events/${id}`).set(auth(token)).send({ name: 'X' })).status).toBe(403);
    expect((await request(app).delete(`/api/events/${id}`).set(auth(token))).status).toBe(403);
    expect((await request(app).delete(`/api/events/${id}`)).status).toBe(401);
  });

  it('admin can delete an event; deleting again 404s', async () => {
    const admin = await createAdmin(db, app);
    const id = insertEvent(db);
    const res = await request(app).delete(`/api/events/${id}`).set(auth(admin.token));
    expect(res.status).toBe(200);
    const list = await request(app).get('/api/events');
    expect(list.body).toEqual([]);
    expect((await request(app).delete(`/api/events/${id}`).set(auth(admin.token))).status).toBe(404);
  });

  it('refuses to delete an event that still has confirmed bookings', async () => {
    const admin = await createAdmin(db, app);
    const { user } = await registerUser(app);
    const id = insertEvent(db, { starts_at: futureDate() });
    db.prepare('INSERT INTO bookings (user_id, event_id, tickets, total_price_paise) VALUES (?, ?, ?, ?)')
      .run(user.id, id, 2, 99800);
    const res = await request(app).delete(`/api/events/${id}`).set(auth(admin.token));
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/booking/i);
  });
});
