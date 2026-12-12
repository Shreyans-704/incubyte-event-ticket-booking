import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import type Database from 'better-sqlite3';
import { parseOr400 } from '../utils/validate';
import { conflict, unauthorized } from '../utils/httpError';
import { signToken, AuthUser } from '../middleware/auth';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  email: z.string().trim().toLowerCase().email('A valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(200),
  // Any role sent by the client is deliberately ignored: public
  // registration always creates a normal user, never an admin.
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('A valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

interface UserRow extends AuthUser {
  password_hash: string;
}

const publicUser = (u: AuthUser): AuthUser => ({ id: u.id, name: u.name, email: u.email, role: u.role });

export function authRouter(db: Database.Database) {
  const router = Router();

  router.post('/register', (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, email, password } = parseOr400(registerSchema, req.body);
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) throw conflict('An account with this email already exists');
      const hash = bcrypt.hashSync(password, 10);
      const info = db
        .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
        .run(name, email, hash, 'user');
      const user: AuthUser = { id: Number(info.lastInsertRowid), name, email, role: 'user' };
      res.status(201).json({ token: signToken(user), user: publicUser(user) });
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = parseOr400(loginSchema, req.body);
      const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as UserRow | undefined;
      // Same message for unknown email and wrong password: do not leak
      // which accounts exist.
      if (!row || !bcrypt.compareSync(password, row.password_hash)) {
        throw unauthorized('Invalid email or password');
      }
      const user = publicUser(row);
      res.json({ token: signToken(user), user });
    } catch (err) {
      next(err);
    }
  });

  return router;
}
