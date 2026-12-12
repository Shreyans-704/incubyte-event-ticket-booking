# Event Ticket Booking System

**Incubyte Software Craftsperson Assessment — TDD Kata**

A full-stack event ticket booking application built test-first with TypeScript, Express, React, Tailwind CSS, and SQLite.

| Area | Result |
| --- | --- |
| Backend API | 11 REST endpoints with JWT authentication and role-based access |
| Frontend | Responsive React application for users and admins |
| Automated tests | **65 passing** — 47 backend and 18 frontend |
| Backend coverage | **96.35% lines, 91.09% branches, 100% functions** |
| Development approach | Red → Green → Refactor, visible in the commit history |

Full test details are available in [TEST_REPORT.md](TEST_REPORT.md).

Users can register, browse upcoming events, search and filter them, book tickets, and cancel their own bookings. Admins manage events and seat counts. The interesting part is not the screens — it is the rules underneath: seats can never be oversold, a cancelled booking returns its seats exactly once, event codes stay unique, and nobody can cancel someone else's booking. Those rules are covered by tests that were written before the code (see the commit history — every feature has a red commit, then a green one).

![Dashboard](docs/screenshots/01-dashboard.png)

| Booking | My bookings |
| --- | --- |
| ![Booking modal](docs/screenshots/02-booking-modal.png) | ![My bookings](docs/screenshots/03-my-bookings.png) |

![Admin panel](docs/screenshots/04-admin-panel.png)

The UI is responsive too:

<img src="docs/screenshots/05-mobile-dashboard.png" alt="Mobile dashboard" width="320" />

## What is included

- User registration and login with JWT authentication
- Admin-only event creation, editing, deletion, and seat management
- Upcoming-event dashboard with search and filters
- Ticket booking with server-side validation and atomic seat updates
- Personal booking history and owner-only cancellation
- SQLite database with seed data and demo accounts
- Backend and frontend automated tests
- Responsive UI for desktop and mobile

## How the system fits together

```text
React + Tailwind frontend
          |
          | REST API over HTTP, JWT in Authorization header
          v
Express + TypeScript backend
          |
          | validation, role checks, business rules, transactions
          v
SQLite database (users, events, bookings)
```

The frontend improves the experience by disabling invalid actions, but it is never trusted. Every important rule is checked again on the server.

## Tech stack

- **Backend:** Node.js, TypeScript, Express, SQLite (better-sqlite3), JWT auth, bcrypt password hashing, zod validation
- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Tests:** Vitest + Supertest (backend), Vitest + Testing Library (frontend)

I picked SQLite because it is a real database that needs zero setup for a reviewer — clone, install, seed, run. Prices are stored as integer paise in the database and converted to rupees at the API boundary, so money never goes through floating-point rounding.

## Running it locally

You need Node.js 20+ and npm. Two terminals:

**Terminal 1 — backend**

```bash
cd backend
npm install
cp .env.example .env        # optional; sensible local defaults exist
npm run seed                # creates the demo accounts + sample events
npm run dev                 # API on http://localhost:4000
```

**Terminal 2 — frontend**

```bash
cd frontend
npm install
npm run dev                 # app on http://localhost:5173
```

The frontend proxies `/api` calls to the backend, so there is nothing else to configure.

### Demo accounts (created by the seed script)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@demo.com` | `admin123` |
| User | `user@demo.com` | `user1234` |

These are local demo accounts only. Public registration always creates a normal user — there is no way to self-register as an admin; the seed script is the only place an admin is created.

## API

All errors come back in one shape: `{ "error": "message" }`. Status codes: `400` validation, `401` not logged in / bad token, `403` logged in but not allowed, `404` not found, `409` conflict (duplicate event code, not enough seats, double cancel, event already started).

| Method | Endpoint | Who | What it does |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | anyone | Register (always role `user`), returns JWT |
| POST | `/api/auth/login` | anyone | Log in, returns JWT |
| POST | `/api/events` | admin | Create an event (unique `eventCode`) |
| GET | `/api/events` | anyone | Upcoming events, soonest first |
| GET | `/api/events/search` | anyone | Filter by `name`, `venue`, `category`, `dateFrom`, `dateTo`, `minPrice`, `maxPrice` |
| PUT | `/api/events/:id` | admin | Update an event (partial updates OK) |
| DELETE | `/api/events/:id` | admin | Delete an event (refused if it has confirmed bookings) |
| POST | `/api/events/:id/book` | logged in | Book `{ tickets }` for an event |
| POST | `/api/events/:id/add-seats` | admin | Add `{ seats }` to an event |
| GET | `/api/bookings/me` | logged in | My bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner only | Cancel a booking, seats are returned |

Example event:

```json
{
  "id": 1,
  "eventCode": "MUSIC-101",
  "name": "Indie Music Night",
  "venue": "City Amphitheatre, Jalandhar",
  "category": "Music",
  "dateTime": "2026-12-18T12:30:00.000Z",
  "ticketPrice": 499,
  "seatsAvailable": 120
}
```

## Business rules and how they are enforced

- **Unique event code** — checked on create and update with a clear error (`Event code "MUSIC-101" is already in use...`), plus a `UNIQUE` constraint in the database as a backstop.
- **Valid ticket count** — must be a whole number, at least 1, and no more than the seats available. Anything else is rejected and the seat count does not change.
- **No booking after the event starts** — checked on the server, and the Book button is disabled in the UI for started or sold-out events.
- **No overselling** — booking runs in a database transaction: check seats, reduce seats, insert booking. If any rule fails, everything rolls back. Two people racing for the last seats cannot both succeed.
- **Booking record** — stores the user, event, ticket count, total price *at booking time* (later price edits do not change what someone paid), booking date/time, and status (`confirmed` / `cancelled`).
- **Cancellation** — only the owner, only before the event starts, and only once. It also runs in a transaction so seats are returned exactly once, never twice.
- **Auth** — passwords are bcrypt-hashed, JWTs expire (7 days by default), and the server reloads the user from the database on every request so role changes take effect immediately.

## Assessment requirements covered

| Requirement | Implementation |
| --- | --- |
| RESTful backend API | Express routes for auth, events, search, booking, add-seats, my bookings, and cancellation |
| Frontend application | React + TypeScript + Tailwind single-page application |
| Real database | SQLite database file through better-sqlite3, with a repeatable seed script |
| Authentication | Registration, login, bcrypt password hashing, and expiring JWTs |
| Admin controls | Only admins can create, update, delete events, or add seats |
| Unique event code | Checked in the API and protected by a database `UNIQUE` constraint |
| Booking rules | Valid whole-number ticket counts, available-seat checks, and no booking after event start |
| Cancellation rules | Owner-only, before event start, and seats returned exactly once |
| Automated tests | 65 tests covering business rules, permissions, validation, UI states, and seed data |
| TDD process | Failing-test commits followed by implementation commits throughout the history |
| AI transparency | AI usage documented below, in commit messages, and in the `prompts/` folder |

## Tests

```bash
npm test                  # backend + frontend, from the repo root
npm run test:coverage     # backend coverage report
```

Latest verified run: **12 December 2026, Node.js v24.22.1**.

| Suite | Test files | Tests | Result |
| --- | ---: | ---: | --- |
| Backend | 9 | 47 | All passing |
| Frontend | 5 | 18 | All passing |
| **Total** | **14** | **65** | **All passing** |

Backend coverage: **96.35% statements/lines, 91.09% branches, 100% functions.** The production build and a live local smoke test of login, event listing, booking, cancellation, double-cancellation rejection, search, admin permissions, and duplicate event-code handling were also verified. Full details are in [TEST_REPORT.md](TEST_REPORT.md).

## Project structure

```
backend/
  src/
    app.ts            Express app factory (used by tests and the server)
    server.ts         entrypoint
    db/               SQLite schema + seed script
    middleware/       JWT auth + admin guard
    routes/           auth, events, bookings
    utils/            error types, validation helper
  tests/              Vitest + Supertest, one file per feature slice
frontend/
  src/
    api/              typed API client + session storage
    components/       EventCard, SearchBar, BookingModal, MyBookings, AdminPanel, AuthForm
    App.tsx           shell, navigation, page state
docs/screenshots/     screenshots used in this README
prompts/              AI chat history (see below)
```

## My AI Usage

This assessment encourages AI use with transparency, so here is exactly how it was used.

**Tool used:** Muse (Meta AI), in a chat session on 12 December 2026. The complete, unedited chat history belongs in the [`prompts/`](prompts/) folder — see the note there.

**How it was used:**

- I gave Muse the assessment brief and asked it to build the project slice by slice, tests first. For every feature, the failing tests were written and run first (red), then the implementation (green), then a refactor where it made sense. That is why the commit history alternates `test: ... (red)` and `feat: ... (green)`.
- Muse generated the code, tests, seed data, screenshots, and the first draft of this README and the test report.
- Every AI-assisted commit says so in the commit body and carries a `Co-authored-by: Muse` trailer. No commit claims manual work that had not happened.
- Design choices I asked for up front: TypeScript on both sides, SQLite for zero-setup review, prices stored as integer paise, transactions around booking/cancellation, and registration that can never create an admin.

**My reflection (draft — I will edit this in my own words after reviewing the code):**

The most useful part of working this way was being forced to state the rules before the code existed. Writing "a booking cannot be cancelled twice and seats are returned only once" as a failing test made the transaction design obvious. I also learned where the UI should mirror the backend rules (disabling the Book button) without ever trusting the UI — the server re-checks everything. The parts I want to be able to explain line by line are the booking and cancellation transactions, the JWT middleware, and why money is stored as integer paise.

**What I still need to do myself before submitting:** review the code, make my own changes and commit them, add the full chat export to `prompts/`, and personalise the reflection above. See [SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md).

## Known limitations / what I would do next

- Search looks at all events (so a started event can still be found, with booking disabled), while the dashboard list shows upcoming only. That was a deliberate choice, but a reviewer might expect search to be upcoming-only too.
- Deleting an event with confirmed bookings is refused rather than cascading — safer for users, but an admin tool would eventually need a proper "cancel event and notify" flow.
- No payment step, email confirmation, or seat selection — out of scope for the kata, but they are the obvious next features.
- For production I would move from SQLite to Postgres, add rate limiting on auth endpoints, and put the JWT in an httpOnly cookie instead of localStorage.
