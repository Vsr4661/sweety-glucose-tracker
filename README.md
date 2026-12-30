# Sweety — Blood Glucose Tracker

**A personal glucose journal with an accessible 3D-inspired interface.**

Sweety is a full-stack application built for the Kenpath Junior Full Stack Developer assignment. A patient can create an account, record up to four blood glucose readings per day, and review daily, month-to-date, and previous-month reports. Each account's data is private to that account.

<p align="center">
  <img src="docs/screenshots/02-dashboard.png" alt="Sweety dashboard showing the daily glucose average, four reading slots, summary metrics, and trend chart" width="900">
</p>

## Contents

- [Highlights](#highlights)
- [Technology stack](#technology-stack)
- [Run locally](#run-locally-step-by-step)
- [Environment variables](#environment-variables)
- [API](#api)
- [Tests](#tests)
- [Screenshots](#screenshots)
- [Project structure](#project-structure)
- [Troubleshooting](#troubleshooting)
- [Notes](#notes)

## Highlights

- React + Vite frontend, Express API and PostgreSQL (using parameterized queries through `pg`).
- Registration, login and logout with bcrypt password hashing and signed, HTTP-only session cookies.
- User-scoped reading CRUD with clear validation, and a PostgreSQL unique constraint on each user's date and time slot.
- Daily, month-to-date and previous-month summaries: count, minimum, maximum and average rounded to one decimal. Daily reports list slots.
- Responsive, CSS-rendered 3D glucose meter, layered shadows, accessible labels, visible keyboard focus, reduced-motion support and tabular numbers.
- Bonus: reading-history pagination, monthly line/area chart, Docker Compose for PostgreSQL.
- Node unit/integration tests and automated Chromium browser smoke test with screenshots.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, CSS, Lucide icons, Recharts |
| API | Node.js, Express, JWT session cookie |
| Database | PostgreSQL 16, node-postgres (`pg`) |
| Security | bcrypt, parameterized SQL, HTTP-only cookies, server-side validation |
| Tests | Node Test Runner, Supertest, PGlite, Playwright |
| Local infrastructure | Docker Compose |

## Run locally: step by step

### 1. Install prerequisites

- [Node.js](https://nodejs.org/) version **22.13 or later** (with npm)
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) or an existing PostgreSQL 16+ server
- A code editor such as VS Code

On an Apple Silicon Mac, download the Apple Silicon edition of Docker Desktop. Open Docker Desktop and wait until the engine is running before continuing.

Confirm the installations:

```bash
node --version
npm --version
git --version
docker compose version
docker info
```

### 2. Clone and install dependencies

```bash
git clone https://github.com/Vsr4661/sweety-glucose-tracker.git
cd sweety-glucose-tracker
npm ci
```

If you downloaded the source ZIP instead of cloning, extract it and open its `sweety` folder in your terminal. Run `npm ci` there.

### 3. Create your local environment file

```bash
cp .env.example .env
openssl rand -hex 32
```

Open `.env` and replace the example value of `JWT_SECRET` with the random string printed above. For the included Docker setup, the other values can remain unchanged:

```dotenv
DATABASE_URL=postgresql://sweety:sweety_dev@localhost:5432/sweety
JWT_SECRET=<paste-your-generated-secret-here>
PORT=4000
APP_TIMEZONE=Asia/Kolkata
COOKIE_SECURE=false
```

Do not commit `.env`. Only the example file belongs in the repository.

### 4. Start PostgreSQL

**Option A — Docker (recommended)**

```bash
docker compose up -d --wait
docker compose ps
```

Wait for PostgreSQL to show a healthy status. It listens on local port `5432`.

**Option B — existing local PostgreSQL**

Skip Docker. Create a PostgreSQL database and user with your local PostgreSQL administration tools:

```sql
CREATE USER sweety WITH PASSWORD 'your-local-password';
CREATE DATABASE sweety OWNER sweety;
```

Update `DATABASE_URL` in `.env` to match your local server and credentials (URL-encode special characters).

### 5. Create tables and seed the demo account

From the project's root directory:

```bash
npm run db:migrate
npm run db:seed
```

Expected output includes `Database schema ready.` and the demo account details. The seed script creates synthetic readings from the current week and previous month; repeated runs do not duplicate readings.

### 6. Start the API and frontend

```bash
npm run dev
```

Keep this terminal running. Open a browser and visit:

| Service | URL |
|---|---|
| React app | [http://localhost:5173](http://localhost:5173) |
| Express API health check | [http://localhost:4000/api/health](http://localhost:4000/api/health) |

The health check should return `{"status":"ok"}`. Vite proxies `/api` to Express, so you do not need to configure cross-origin requests.

### 7. Sign in and explore

| Demo sign-in | Value |
|---|---|
| Email | `demo@sweety.test` |
| Password | `SweetyDemo123!` |

Use **Demo login** on the sign-in page, or create a new account to see the empty state. Add a reading through the dashboard, edit/delete it from history, and change the report date to explore the three report ranges.

These are intentionally public **demo-only** credentials. Do not seed real health information or enable this account in a real deployment.

### First-time setup: all commands together (macOS / Linux)

Use this only for a fresh installation, from the project root folder. Start Docker Desktop first.

```bash
npm ci &&
cp .env.example .env &&
node --input-type=module -e "import {readFileSync,writeFileSync} from 'node:fs'; import {randomBytes} from 'node:crypto'; const data=readFileSync('.env','utf8'); writeFileSync('.env',data.replace(/^JWT_SECRET=.*$/m,'JWT_SECRET='+randomBytes(32).toString('hex')));" &&
docker compose up -d --wait &&
npm run db:migrate &&
npm run db:seed &&
npm run dev
```

### Restart the app later

```bash
docker compose up -d --wait
npm run dev
```

Press **Ctrl+C** to stop the app. Run `docker compose stop` to pause PostgreSQL while preserving saved data. You do not need to reinstall or reseed on every restart.

### Run frontend and API separately (optional)

In terminal 1:

```bash
npm run server
```

In terminal 2:

```bash
npm run client
```

### Production-style build

```bash
npm run build
npm start
```

Open [http://localhost:4000](http://localhost:4000). Express serves the built React application and API together. Set `COOKIE_SECURE=true` when serving with HTTPS.

## Deploying on Vercel

The repository includes Vercel configuration for the React/Vite client and an Express serverless API. Use a dedicated PostgreSQL database (for example Neon), never a database used by another project.

1. Import this repository in Vercel. The build command and output directory are configured in `vercel.json`.
2. Connect the dedicated Postgres database and provide `DATABASE_URL` and a random `JWT_SECRET` (at least 32 characters) as secret environment variables.
3. Set `VITE_PUBLIC_DEMO=true` for the browser build. The Vercel API always uses isolated synthetic demo sessions and secure HTTPS cookies.
4. Apply `db/schema.sql` to the database (`npm run db:migrate` with the production database URL supplied securely). Do not commit credentials.
5. Deploy and verify `/api/health` and the Demo login, reports and reading-management flow.

The public demo automatically creates per-visitor sample accounts, disables registration, and expires demo sessions after 24 hours. Abandoned demo records are cleaned during subsequent demo sign-ins. Never enter real medical data on the public site. Local development retains the original registration and login flow.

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

**Verification:** 11 automated backend tests, browser smoke testing for authentication and CRUD, and a successful production build. The PostgreSQL 16.16 server, migration, repeatable seed, and API/Vite proxy were also checked independently.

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

These screenshots were captured from the working application with synthetic demo data.

### Dashboard

<p align="center">
  <img src="docs/screenshots/02-dashboard.png" alt="Desktop overview with the 3D glucose meter and daily readings" width="900">
</p>

### Sign-in and add reading

| Sign-in screen | Add reading |
|---|---|
| <img src="docs/screenshots/01-login.png" alt="Sign-in page and demo access" width="440"> | <img src="docs/screenshots/03-add-reading.png" alt="Glucose reading form with date, slot and value" width="440"> |

### Month-to-date and previous-month reports

| Month-to-date | Previous month |
|---|---|
| <img src="docs/screenshots/04-month-to-date-report.png" alt="Month-to-date report with daily glucose trend" width="440"> | <img src="docs/screenshots/06-previous-month-report.png" alt="Report for the previous calendar month" width="440"> |

### Responsive mobile dashboard

<p align="center">
  <img src="docs/screenshots/05-mobile.png" alt="Sweety dashboard optimized for a mobile screen" width="290">
</p>

All original screenshots are in [docs/screenshots/](docs/screenshots/).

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

## Troubleshooting

| Issue | What to check |
|---|---|
| `docker: command not found` | Install Docker Desktop and open it. Confirm `docker compose version`. |
| Cannot connect to database / `ECONNREFUSED` | Run `docker compose up -d --wait` and `docker compose ps`. Verify `DATABASE_URL`. |
| Missing tables or login fails on demo account | Run `npm run db:migrate`, then `npm run db:seed`. |
| Invalid JWT secret | Ensure `JWT_SECRET` in `.env` is at least 32 characters. |
| Port 5432 already in use | Stop the conflicting local PostgreSQL service, or change the host port in Compose and in `DATABASE_URL`. |
| Port 4000 already in use | Set a free `PORT` in `.env`, then restart API and frontend. |
| Frontend cannot reach the API | Confirm both processes are running and check the API health URL. |
| `bcrypt` or Vite install-script error | Use the recommended Node LTS version; confirm npm completed `npm ci` successfully before starting the app. |

If the database is unhealthy, inspect its logs:

```bash
docker compose logs postgres --tail=50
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


