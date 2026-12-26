# Sweety • Blood Glucose Tracker

A small full-stack glucose journal built for the Kenpath Junior Full Stack Developer assignment. Sweety lets a patient record up to four glucose readings per day and review daily, month-to-date and previous-month reports.

![Sweety dashboard](docs/screenshots/02-dashboard.png)

## Highlights

- React + Vite frontend, Express API and PostgreSQL (using parameterized queries through `pg`).
- Registration, login and logout with bcrypt password hashing and signed, HTTP-only session cookies.
- User-scoped reading CRUD with clear validation, and a PostgreSQL unique constraint on each user's date and time slot.
- Daily, month-to-date and previous-month summaries: count, minimum, maximum and average rounded to one decimal. Daily reports list slots.
- Responsive, CSS-rendered 3D glucose meter, layered shadows, accessible labels, visible keyboard focus, reduced-motion support and tabular numbers.
- Bonus: reading-history pagination, monthly line/area chart, Docker Compose for PostgreSQL.
- Node unit/integration tests and automated Chromium browser smoke test with screenshots.

## Quick start (local)

Requirements: Node.js 22+, npm, PostgreSQL 16+ (or Docker Desktop).

```bash
npm ci
cp .env.example .env
```

Edit `.env` to configure the PostgreSQL connection and set a **unique, random JWT secret**. For example, generate one with `openssl rand -hex 32`. Never commit your `.env`.

### 1. Start PostgreSQL

**Option A — Docker (recommended)**

```bash
docker compose up -d
docker compose ps
```

The Compose service uses the database, username and local development password shown in `.env.example`. The database is available at port 5432.

**Option B — existing local PostgreSQL**

Create a database and user with your local PostgreSQL tools:

```sql
CREATE USER sweety WITH PASSWORD 'your-local-password';
CREATE DATABASE sweety OWNER sweety;
```

Set `DATABASE_URL` in `.env` to match your credentials (URL-encode special characters).

### 2. Create the schema and demo data

```bash
npm run db:migrate
npm run db:seed
```

The seed script creates a demo account and sample readings from the current week plus the previous month. Running it again does not duplicate readings.

| Demo sign-in | Value |
|---|---|
| Email | demo@sweety.test |
| Password | SweetyDemo123! |

These are intentionally public **demo-only** credentials. Do not seed real health information or enable this account in a real deployment.

### 3. Run both applications

```bash
npm run dev
```

Open **http://localhost:5173**. The frontend's development server proxies `/api` calls to the Express API (default port 4000).

To run the applications in separate terminal windows:

```bash
npm run server
npm run client
```

For a production-style build locally:

```bash
npm run build
npm start
```

Open **http://localhost:4000**; Express serves the built React app and API together. Set `COOKIE_SECURE=true` when serving with HTTPS.

## Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign session tokens; minimum 32 characters |
| `PORT` | HTTP port for Express (default 4000) |
| `APP_TIMEZONE` | IANA timezone used to decide today's date (default Asia/Kolkata) |
| `COOKIE_SECURE` | Set true when behind HTTPS; false for local HTTP |

The optional browser test supports `CHROMIUM_PATH` for a locally installed Chromium binary.

## API

All endpoints below use JSON, except logout and delete (204). Authenticated endpoints rely on the sign-in session cookie. To test the API manually, retain this cookie between requests (e.g. through Postman or `curl -c cookies.txt -b cookies.txt`).

| Method | Route | Purpose |
|---|---|---|
| POST | /api/auth/register | Create account: name, email, password |
| POST | /api/auth/login | Sign in: email, password |
| POST | /api/auth/logout | Clear session |
| GET | /api/auth/me | Current user and server date |
| GET | /api/readings?page=1&limit=20 | Paginated readings; optional `date=YYYY-MM-DD` |
| POST | /api/readings | Create reading |
| PUT | /api/readings/:id | Replace reading fields |
| DELETE | /api/readings/:id | Delete reading |
| GET | /api/reports?date=2026-10-15 | All three report ranges |
| GET | /api/health | Server status |

Example reading body:

```json
{ "date": "2026-10-15", "slot": "morning", "value": 105 }
```

Valid slots are `morning`, `breakfast`, `lunch`, and `dinner`. Values must be integer numbers in the inclusive range 40–600 mg/dL.

The report date ranges are inclusive:
- **Daily:** selected date only.
- **Month-to-date:** first of the selected month up to the selected date.
- **Monthly:** first through last day of the month before the selected date.

For example, selecting October 15, 2026 yields October 15, October 1–15 and September 1–30. Empty reports return count 0 and null statistics.

## Tests

```bash
npm test
```

Tests use PGlite, an embedded PostgreSQL-compatible WASM build, to run the actual schema and SQL against a fresh database without needing Docker. They cover:

- bcrypt password hashing, login/logout and unauthorized requests
- valid bounds, missing values, fractional/out-of-range values, invalid dates/slots
- per-day limit, duplicate constraint and direct database constraints
- ownership checks on readings, edits, deletes and reports
- report statistics, empty reports, month/year boundaries and leap year
- pagination and deletion

Optional browser smoke test:

```bash
npx playwright install chromium
npm run test:browser
```

It runs the built React application against an isolated seeded test database, verifies login, create/edit/delete and reports, and saves fresh screenshots in `docs/screenshots/`. It can also use an installed Chromium binary: `CHROMIUM_PATH=/path/to/chromium npm run test:browser`.

## Screenshots

- [Sign in](docs/screenshots/01-login.png)
- [Dashboard](docs/screenshots/02-dashboard.png)
- [Add reading](docs/screenshots/03-add-reading.png)
- [Month-to-date report](docs/screenshots/04-month-to-date-report.png)
- [Mobile dashboard](docs/screenshots/05-mobile.png)
- [Previous-month report](docs/screenshots/06-previous-month-report.png)

## Project structure

```text
client/                 React frontend, styles and Vite config
server/src/             Express application, domain validation, PostgreSQL adapter and seed
server/tests/           Node test and PostgreSQL integration tests
db/schema.sql           Users/readings tables, checks, unique constraint and index
scripts/                Browser smoke test and screenshot generator
docs/screenshots/       Actual app screenshots generated from synthetic data
docker-compose.yml      Local PostgreSQL container
.env.example            Environment template
```

## Notes

### Assumptions
- The assignment specifies MERN in its heading but asks specifically for PostgreSQL, so this implementation uses React, Express, Node and PostgreSQL (PERN).
- Each reading has a calendar date and a categorical slot, not an exact timestamp. The configured application timezone defines today's date.
- A user can edit a reading's date, slot and value but never another user's reading. Four permitted slots plus the database uniqueness constraint enforce the daily maximum even with concurrent requests. When four slots already exist, the API reports the daily cap; otherwise duplicate slots produce a slot-specific error.
- The chart plots the average for each recorded day to avoid connecting individual irregular time slots; days without readings are omitted.
- The glucose meter is a CSS illustration showing the recorded average, not a medical device or clinical recommendation.
- The demo uses synthetic values only. This is an assignment, not production medical software.

### Improvements with more time
- Add login throttling, password reset, token revocation/rotation and account settings.
- Add CI using a full standalone PostgreSQL service, accessibility automation and more frontend component tests.
- Split larger frontend components into modules and extract repeated data-fetching behavior into hooks.
- Introduce SQL summary aggregation for large datasets, monitoring, secure database backups and production privacy/security review before handling real health data.

## Design reference

The design was inspired by the principles described in [9 small UI rules that make a website feel expensive](https://www.youtube.com/shorts/cN0O9EqxzPo): ease-out motion, compact headings, comfortable measure, tabular numbers, layered shadows, external form labels, generous tap targets, visible focus, and reserved illustration space. The design is original and uses CSS depth rather than reproducing the reference's visual assets.
