import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type Database from 'better-sqlite3';
import { forbidden, unauthorized } from '../utils/httpError';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function jwtSecret(): string {
  return process.env.JWT_SECRET || 'dev-only-secret-change-me-in-env';
}

export function signToken(user: AuthUser): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    jwtSecret(),
    { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'] },
  );
}

/** Requires a valid Bearer JWT; reloads the user so role changes take effect. */
export function requireAuth(db: Database.Database) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const header = req.headers.authorization || '';
      const [scheme, token] = header.split(' ');
      if (scheme !== 'Bearer' || !token) throw unauthorized('Missing or malformed Authorization header');
      let payload: jwt.JwtPayload;
      try {
        payload = jwt.verify(token, jwtSecret()) as jwt.JwtPayload;
      } catch {
        throw unauthorized('Invalid or expired token');
      }
      const user = db
        .prepare('SELECT id, name, email, role FROM users WHERE id = ?')
        .get(Number(payload.sub)) as AuthUser | undefined;
      if (!user) throw unauthorized('User no longer exists');
      req.user = user;
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(unauthorized());
  if (req.user.role !== 'admin') return next(forbidden('Admin access required'));
  next();
}
