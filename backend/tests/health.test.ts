import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { createDb } from '../src/db/database';
import type Database from 'better-sqlite3';

describe('GET /api/health', () => {
  let db: Database.Database;
  beforeEach(() => { db = createDb(':memory:'); });
  afterEach(() => { db.close(); });

  it('returns ok status', async () => {
    const res = await request(createApp(db)).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns a consistent error shape for unknown routes', async () => {
    const res = await request(createApp(db)).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeTypeOf('string');
  });
});
