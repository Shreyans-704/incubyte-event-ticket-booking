import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type Database from 'better-sqlite3';
import { setup, registerUser, createAdmin, auth, futureDate, pastDate, insertEvent } from './helpers';

const validEvent = () => ({
  eventCode: 'EVT-100',
  name: 'Indie Music Night',
  venue: 'City Amphitheatre',
  category: 'Music',
  dateTime: futureDate(10),
  ticketPrice: 499.5,
  seatsAvailable: 120,
});

describe('events: create and list', () => {
  let db: Database.Database;
  let app: ReturnType<typeof setup>['app'];
  beforeEach(() => { ({ db, app } = setup()); });
  afterEach(() => { db.close(); });

  it('admin can create an event; price round-trips without float errors', async () => {
    const admin = await createAdmin(db, app);
    const body = validEvent();
    const res = await request(app).post('/api/events').set(auth(admin.token)).send(body);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      eventCode: 'EVT-100', name: 'Indie Music Night', venue: 'City Amphitheatre',
      category: 'Music', ticketPrice: 499.5, seatsAvailable: 120,
    });
    expect(res.body.id).toBeTypeOf('number');
    expect(new Date(res.body.dateTime).toISOString()).toBe(new Date(body.dateTime).toISOString());
  });

  it('accepts "code" as an alias for eventCode on create', async () => {
    const admin = await createAdmin(db, app);
    const { eventCode, ...rest } = validEvent();
    const res = await request(app).post('/api/events').set(auth(admin.token)).send({ ...rest, code: 'EVT-ALIAS' });
    expect(res.status).toBe(201);
    expect(res.body.eventCode).toBe('EVT-ALIAS');
  });

  it('rejects a duplicate event code with a clear 409', async () => {
    const admin = await createAdmin(db, app);
    await request(app).post('/api/events').set(auth(admin.token)).send(validEvent());
    const res = await request(app).post('/api/events').set(auth(admin.token))
      .send({ ...validEvent(), name: 'Copycat Event' });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/code/i);
    expect(res.body.error).toMatch(/EVT-100/);
  });

  it('non-admin cannot create events (403) and anonymous gets 401', async () => {
    const { token } = await registerUser(app);
    const asUser = await request(app).post('/api/events').set(auth(token)).send(validEvent());
    expect(asUser.status).toBe(403);
    const anon = await request(app).post('/api/events').send(validEvent());
    expect(anon.status).toBe(401);
    const badToken = await request(app).post('/api/events').set(auth('not-a-token')).send(validEvent());
    expect(badToken.status).toBe(401);
  });

  it('validates event input', async () => {
    const admin = await createAdmin(db, app);
    const cases = [
      { ...validEvent(), name: '' },
      { ...validEvent(), eventCode: '' },
      { ...validEvent(), dateTime: 'not-a-date' },
      { ...validEvent(), ticketPrice: -5 },
      { ...validEvent(), seatsAvailable: -1 },
      { ...validEvent(), seatsAvailable: 2.5 },
      { ...validEvent(), ticketPrice: 'free' },
    ];
    for (const body of cases) {
      const res = await request(app).post('/api/events').set(auth(admin.token)).send(body);
      expect(res.status).toBe(400);
      expect(res.body.error).toBeTypeOf('string');
    }
  });

  it('GET /api/events lists only upcoming events, soonest first', async () => {
    insertEvent(db, { code: 'PAST-1', starts_at: pastDate(2) });
    insertEvent(db, { code: 'SOON-1', starts_at: futureDate(2) });
    insertEvent(db, { code: 'LATER-1', starts_at: futureDate(20) });
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(200);
    expect(res.body.map((e: any) => e.eventCode)).toEqual(['SOON-1', 'LATER-1']);
  });
});
