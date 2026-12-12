# Submission checklist

Deadline: **Sunday 13 December 2026, 10:00 PM IST** (Google Form).

## Already done

- [x] Full-stack app: Express + TypeScript + SQLite backend, React + TypeScript + Tailwind frontend
- [x] Every endpoint from the assessment, with admin-only and owner-only rules enforced on the server
- [x] All business rules implemented and tested (unique event code, ticket limits, past-event booking, seat transactions, owner-only cancel, no double cancel)
- [x] TDD commit history: red test commits before green implementation commits, plus a refactor commit
- [x] 65 tests passing (47 backend + 18 frontend), backend coverage 96.35% lines / 91.09% branches / 100% functions — see TEST_REPORT.md
- [x] README with setup instructions, demo accounts, API table, screenshots, and the "My AI Usage" section
- [x] Real screenshots in `docs/screenshots/`
- [x] Seed script with demo admin + user + sample events
- [x] AI transparency in every commit (explanation + `Co-authored-by: Muse` trailer)
- [x] `prompts/` folder created with instructions

## Left for Shreyans (manual steps)

- [ ] **Review the code yourself** — run backend + frontend, log in as admin and user, book and cancel something. Be ready to explain the booking/cancel transactions and the auth middleware.
- [ ] **Make your own manual changes and commit them** (without the AI co-author trailer, or noting clearly what you changed). Small honest changes are fine — for example tweak wording, rename something, add a test of your own, or adjust a style. The README reflection is a draft: rewrite it in your own words in the same commit or a separate one.
- [ ] **Add the complete, unedited chat history** to `prompts/` (see `prompts/README.md`). Do not summarise it.
- [ ] **Create the GitHub repo** named `incubyte-event-ticket-booking`, make it public, and push:
  ```bash
  git remote add origin https://github.com/Shreyans-704/incubyte-event-ticket-booking.git
  git push -u origin main
  ```
  (A git bundle fallback also exists next to the repo folder if pushing is a problem — the assessment accepts a bundle.)
- [ ] **Submit the Google Form** with the repo link before 13 Dec 2026, 10:00 PM IST. Aim for 8 PM to leave buffer.
- [ ] Double-check after pushing: repo is public, README renders with screenshots, commit history is visible, no `.env` or database files were committed.
