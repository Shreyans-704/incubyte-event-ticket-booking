# Test Report

Latest verified run: **12 December 2026**, Node.js **v24.22.1**, npm **10.9.4**.

This report records the automated test results, backend coverage, production build check, and live local smoke test for the Event Ticket Booking System.

## How to run

```bash
npm test                  # backend + frontend (repo root)
npm --prefix backend test
npm --prefix frontend test
npm run test:coverage     # backend coverage
```

## Results

| Suite | Test files | Tests | Result |
| --- | --- | --- | --- |
| Backend (Vitest + Supertest) | 9 | 47 | All passing |
| Frontend (Vitest + Testing Library) | 5 | 18 | All passing |
| **Total** | **14** | **65** | **All passing** |

Backend coverage (v8, `src/server.ts` entrypoint excluded):

| Metric | Coverage |
| --- | --- |
| Statements | 96.35% |
| Lines | 96.35% |
| Branches | 91.09% |
| Functions | 100% |

Per area: auth routes 100%, bookings routes 100% lines, events routes 98.85% lines, auth middleware 100% lines. The uncovered lines are mostly the central 500-error handler, the seed script's command-line entrypoint, and database directory creation — paths that need a real failure or a real file to exercise.

## What is covered

Backend tests are organised by feature slice, mirroring the red/green commit history:

- `health.test.ts` — health endpoint, consistent `{error}` shape for unknown routes
- `auth.test.ts` — register, duplicate email (409), validation (400), no self-assigned admin role, login, wrong password / unknown email (401), password stored as a bcrypt hash
- `events.test.ts` — admin create, `code` alias, duplicate event code (409 with the code in the message), role guards (401/403), input validation, upcoming-only listing sorted soonest first, price round-trip without float errors
- `search.test.ts` — name/venue/category partial case-insensitive search, date range, price range, combined filters, empty result, invalid or inverted ranges (400)
- `event-admin.test.ts` — update, duplicate code on update, keeping your own code, validation, 404s, role guards, delete, refusing to delete an event with confirmed bookings
- `booking.test.ts` — happy path with seat decrement, total price frozen at booking time, auth required, 404, invalid ticket counts (0, negative, fractional, non-numeric) with no seat change, more tickets than seats (409), booking exactly the remaining seats then sold out, past event rejected, two users cannot oversell the last seats
- `add-seats.test.ts` — admin adds seats, role guards, invalid counts, 404
- `cancel.test.ts` — my-bookings isolation between users, owner cancel returns seats, double cancel rejected with seats returned only once, non-owner gets 403, cancel after event start rejected, 404, freed seats can be rebooked
- `seed.test.ts` — demo admin/user can log in with the right roles, sample events exist, seeding twice does not duplicate data

Frontend tests:

- `utils.test.ts` — price formatting (Indian digit grouping), `isBookable` (sold out / started), `canCancel` (cancelled / started)
- `EventCard.test.tsx` — details + enabled Book button, Sold out state, Event started state
- `BookingModal.test.tsx` — quantity selector with live total, cannot go below 1 or above seats available
- `MyBookings.test.tsx` — listing with cancel where cancellable, no cancel button on cancelled bookings, empty state
- `AdminPanel.test.tsx` — event list actions, new-event form submission with parsed numbers, edit flow

## Build and live local smoke checks

Also verified on 12 December 2026:

- `npm test` — **65 tests passed, 0 failed** (47 backend + 18 frontend).
- `npm run test:coverage` — backend coverage **96.35% statements/lines, 91.09% branches, 100% functions**.
- `npm run build` — backend TypeScript compiles; frontend `tsc -b && vite build` succeeds.
- Backend started locally on `http://localhost:4000`; `GET /api/health` returned `200 {"status":"ok"}`.
- Frontend started locally on `http://localhost:5173` and returned HTTP 200.
- Seed script created the demo admin, demo user, and 6 sample events.
- Admin login (`admin@demo.com`) and user login (`user@demo.com`) both returned HTTP 200 with the correct roles.
- Event listing returned the 6 seeded upcoming events.
- Booking 2 tickets for Indie Music Night returned HTTP 201, total price ₹998, and reduced available seats from 120 to 118.
- My bookings returned the new booking for the logged-in user.
- Cancellation returned HTTP 200 and restored available seats from 118 to 120.
- A second cancellation attempt correctly returned HTTP 409: “This booking has already been cancelled.”
- Category search returned HTTP 200.
- A normal user attempting to create an event correctly received HTTP 403.
- Creating an event with an existing event code correctly returned HTTP 409 with a clear duplicate-code message.
- Screenshots in `docs/screenshots/` were captured from the real frontend with the demo seed data.

## Conclusion

All automated tests pass, the production build succeeds, and the complete local flow — seed, login, browse, book, view bookings, cancel, and reject invalid actions — works as expected.
