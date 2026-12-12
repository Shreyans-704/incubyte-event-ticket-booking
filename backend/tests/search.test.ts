import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type Database from 'better-sqlite3';
import { setup, futureDate, insertEvent } from './helpers';

describe('GET /api/events/search', () => {
  let db: Database.Database;
  let app: ReturnType<typeof setup>['app'];
  beforeEach(() => {
    ({ db, app } = setup());
    insertEvent(db, { code: 'MUS-1', name: 'Indie Music Night', venue: 'City Amphitheatre', category: 'Music', starts_at: futureDate(5), price_paise: 49900 });
    insertEvent(db, { code: 'TEC-1', name: 'React India Conf', venue: 'Tech Park Hall', category: 'Conference', starts_at: futureDate(15), price_paise: 199900 });
    insertEvent(db, { code: 'MUS-2', name: 'Classical Evening', venue: 'City Amphitheatre', category: 'Music', starts_at: futureDate(25), price_paise: 99900 });
  });
  afterEach(() => { db.close(); });

  const codes = (res: any) => res.body.map((e: any) => e.eventCode);

  it('searches by name (partial, case-insensitive)', async () => {
    const res = await request(app).get('/api/events/search').query({ name: 'music' });
    expect(res.status).toBe(200);
    expect(codes(res)).toEqual(['MUS-1']);
  });

  it('searches by venue and category', async () => {
    expect(codes(await request(app).get('/api/events/search').query({ venue: 'amphitheatre' })))
      .toEqual(['MUS-1', 'MUS-2']);
    expect(codes(await request(app).get('/api/events/search').query({ category: 'conference' })))
      .toEqual(['TEC-1']);
  });

  it('filters by date range', async () => {
    const res = await request(app).get('/api/events/search').query({
      dateFrom: futureDate(10), dateTo: futureDate(20),
    });
    expect(codes(res)).toEqual(['TEC-1']);
  });

  it('filters by price range in rupees', async () => {
    const res = await request(app).get('/api/events/search').query({ minPrice: 900, maxPrice: 1500 });
    expect(codes(res)).toEqual(['MUS-2']);
  });

  it('combines filters and returns empty array when nothing matches', async () => {
    const res = await request(app).get('/api/events/search').query({ category: 'Music', maxPrice: 600 });
    expect(codes(res)).toEqual(['MUS-1']);
    const none = await request(app).get('/api/events/search').query({ name: 'zzzz' });
    expect(none.status).toBe(200);
    expect(none.body).toEqual([]);
  });

  it('rejects invalid filter values with 400', async () => {
    for (const q of [{ minPrice: 'abc' }, { dateFrom: 'junk' }, { minPrice: 1000, maxPrice: 100 }]) {
      const res = await request(app).get('/api/events/search').query(q);
      expect(res.status).toBe(400);
      expect(res.body.error).toBeTypeOf('string');
    }
  });
});
