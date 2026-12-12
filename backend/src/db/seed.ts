import bcrypt from 'bcryptjs';
import type Database from 'better-sqlite3';
import { createDb } from './database';

/**
 * Demo accounts for local review only. These are printed in the README so
 * a reviewer can log in as admin and as a normal user without registering.
 * Never use them anywhere real.
 */
export const DEMO_ADMIN = { name: 'Demo Admin', email: 'admin@demo.com', password: 'admin123' };
export const DEMO_USER = { name: 'Demo User', email: 'user@demo.com', password: 'user1234' };

const inDays = (days: number, hour = 18) => {
  const d = new Date(Date.now() + days * 86400000);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const SAMPLE_EVENTS = [
  { code: 'MUSIC-101', name: 'Indie Music Night', venue: 'City Amphitheatre, Jalandhar', category: 'Music', startsAt: inDays(6), price: 499, seats: 120 },
  { code: 'TECH-201', name: 'React & TypeScript Meetup', venue: 'Innovation Hub, Mohali', category: 'Conference', startsAt: inDays(10, 10), price: 299, seats: 80 },
  { code: 'FOOD-301', name: 'Street Food Festival', venue: 'Central Park Grounds', category: 'Food', startsAt: inDays(14, 12), price: 199, seats: 300 },
  { code: 'ART-401', name: 'Modern Art Exhibition', venue: 'Gallery Nine', category: 'Art', startsAt: inDays(18, 11), price: 350, seats: 8 },
  { code: 'SPORT-501', name: 'City Marathon 10K', venue: 'Riverfront Stadium', category: 'Sports', startsAt: inDays(25, 6), price: 799, seats: 500 },
  { code: 'COMEDY-601', name: 'Stand-up Comedy Evening', venue: 'The Laugh Club', category: 'Comedy', startsAt: inDays(4, 20), price: 599, seats: 0 },
];

/** Inserts demo data if it is not there yet, so re-running is harmless. */
export function seedDatabase(db: Database.Database) {
  const insertUser = db.prepare(
    'INSERT OR IGNORE INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
  );
  insertUser.run(DEMO_ADMIN.name, DEMO_ADMIN.email, bcrypt.hashSync(DEMO_ADMIN.password, 10), 'admin');
  insertUser.run(DEMO_USER.name, DEMO_USER.email, bcrypt.hashSync(DEMO_USER.password, 10), 'user');

  const insertEvent = db.prepare(
    `INSERT OR IGNORE INTO events (code, name, venue, category, starts_at, price_paise, seats_available)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const e of SAMPLE_EVENTS) {
    insertEvent.run(e.code, e.name, e.venue, e.category, e.startsAt, Math.round(e.price * 100), e.seats);
  }
}

if (require.main === module) {
  const dbPath = process.env.DATABASE_PATH || './data/app.db';
  const db = createDb(dbPath);
  seedDatabase(db);
  db.close();
  console.log(`Seeded ${dbPath}`);
  console.log(`  Admin: ${DEMO_ADMIN.email} / ${DEMO_ADMIN.password}`);
  console.log(`  User:  ${DEMO_USER.email} / ${DEMO_USER.password}`);
}
