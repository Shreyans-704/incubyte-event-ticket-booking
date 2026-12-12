import request from 'supertest';
import bcrypt from 'bcryptjs';
import type { Express } from 'express';
import type Database from 'better-sqlite3';
import { createApp } from '../src/app';
import { createDb } from '../src/db/database';

export function setup() {
  const db = createDb(':memory:');
  const app = createApp(db);
  return { db, app };
}

export const futureDate = (days = 7) => new Date(Date.now() + days * 86400000).toISOString();
export const pastDate = (days = 1) => new Date(Date.now() - days * 86400000).toISOString();

export async function registerUser(
  app: Express,
  overrides: Record<string, unknown> = {},
) {
  const body = {
    name: 'Test User',
    email: 'user@example.com',
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(body);
  return { res, body, token: res.body.token as string, user: res.body.user };
}

/** Inserts an admin directly (public registration must never create one) and logs in. */
export async function createAdmin(db: Database.Database, app: Express) {
  const email = 'admin@example.com';
  const password = 'adminpass123';
  db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run('Admin', email, bcrypt.hashSync(password, 10), 'admin');
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { token: res.body.token as string, user: res.body.user, email, password };
}

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

export function insertEvent(
  db: Database.Database,
  overrides: Record<string, unknown> = {},
) {
  const e = {
    code: 'EVT-001',
    name: 'Tech Fest 2027',
    venue: 'NIT Jalandhar Auditorium',
    category: 'Conference',
    starts_at: futureDate(),
    price_paise: 49900,
    seats_available: 100,
    ...overrides,
  };
  const info = db
    .prepare(
      `INSERT INTO events (code, name, venue, category, starts_at, price_paise, seats_available)
       VALUES (@code, @name, @venue, @category, @starts_at, @price_paise, @seats_available)`,
    )
    .run(e);
  return Number(info.lastInsertRowid);
}
