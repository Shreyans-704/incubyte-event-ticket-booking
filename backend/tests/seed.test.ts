import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type Database from 'better-sqlite3';
import { setup } from './helpers';
import { seedDatabase, DEMO_ADMIN, DEMO_USER } from '../src/db/seed';

describe('seed script', () => {
  let db: Database.Database;
  let app: ReturnType<typeof setup>['app'];
  beforeEach(() => { ({ db, app } = setup()); });
  afterEach(() => { db.close(); });

  it('creates a demo admin, demo user and sample upcoming events', async () => {
    seedDatabase(db);
    const adminLogin = await request(app).post('/api/auth/login')
      .send({ email: DEMO_ADMIN.email, password: DEMO_ADMIN.password });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe('admin');
    const userLogin = await request(app).post('/api/auth/login')
      .send({ email: DEMO_USER.email, password: DEMO_USER.password });
    expect(userLogin.status).toBe(200);
    expect(userLogin.body.user.role).toBe('user');
    const events = await request(app).get('/api/events');
    expect(events.body.length).toBeGreaterThanOrEqual(4);
  });

  it('is safe to run twice without duplicating data', () => {
    seedDatabase(db);
    seedDatabase(db);
    const users = db.prepare('SELECT COUNT(*) AS n FROM users').get() as any;
    const events = db.prepare('SELECT COUNT(*) AS n FROM events').get() as any;
    expect(users.n).toBe(2);
    expect(events.n).toBeGreaterThanOrEqual(4);
    const codes = db.prepare('SELECT code, COUNT(*) AS n FROM events GROUP BY code HAVING n > 1').all();
    expect(codes).toEqual([]);
  });
});
