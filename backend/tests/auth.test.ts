import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import type Database from 'better-sqlite3';
import { setup, registerUser } from './helpers';

describe('auth', () => {
  let db: Database.Database;
  let app: ReturnType<typeof setup>['app'];
  beforeEach(() => { ({ db, app } = setup()); });
  afterEach(() => { db.close(); });

  it('registers a user, returns a JWT and never returns the password', async () => {
    const { res } = await registerUser(app);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({ name: 'Test User', email: 'user@example.com', role: 'user' });
    expect(JSON.stringify(res.body)).not.toContain('password123');
    const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('user@example.com') as any;
    expect(row.password_hash).not.toBe('password123');
    expect(row.password_hash.startsWith('$2')).toBe(true); // bcrypt hash
  });

  it('does not let public registration self-assign the admin role', async () => {
    const { res } = await registerUser(app, { role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it('rejects a duplicate email with 409', async () => {
    await registerUser(app);
    const { res } = await registerUser(app);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already/i);
  });

  it('rejects invalid registration input with 400', async () => {
    for (const body of [
      { name: '', email: 'a@b.com', password: 'password123' },
      { name: 'A', email: 'not-an-email', password: 'password123' },
      { name: 'A', email: 'a@b.com', password: 'short' },
      {},
    ]) {
      const res = await request(app).post('/api/auth/register').send(body);
      expect(res.status).toBe(400);
      expect(res.body.error).toBeTypeOf('string');
    }
  });

  it('logs in with correct credentials', async () => {
    await registerUser(app);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@example.com', password: 'password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user.email).toBe('user@example.com');
  });

  it('rejects wrong password and unknown email with 401', async () => {
    await registerUser(app);
    const wrong = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@example.com', password: 'wrong-password' });
    expect(wrong.status).toBe(401);
    const unknown = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'password123' });
    expect(unknown.status).toBe(401);
  });

  it('rejects malformed login input with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'x' });
    expect(res.status).toBe(400);
  });
});
