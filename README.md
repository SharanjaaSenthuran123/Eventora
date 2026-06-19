# Eventora

Smart university event management platform — seat-limited registration, QR tickets, organizer tools, and admin analytics.

## Quick start (API + frontend)

**Terminal 1 — API server (port 4000):**

```bash
cd server
npm install
npm run dev
```

**Terminal 2 — static frontend (port 3000):**

```bash
npx serve public
```

Open http://localhost:3000

API base URL: `http://localhost:4000/api` (configured in `public/js/config/api.config.js`)

## First user setup

1. Start the API server — categories and departments are seeded automatically on first run.
2. Open http://localhost:3000/auth/register.html and create a real account.
3. **The first registered user becomes admin** automatically.
4. Optionally set `ADMIN_EMAIL=you@university.edu` in `server/.env` to auto-promote a specific email to admin.

### Test the full flow

1. **Register** as student → browse events → register for an event → view QR ticket.
2. **Admin** → Users → promote your account to **organizer**.
3. **Organizer** → Create event → Publish → view attendees → check-in via scanner.
4. **Admin** → Analytics, audit log, featured events.

## Architecture

| Layer | Stack |
|-------|-------|
| **Frontend** | Static MPA in `public/` — fetches REST API |
| **Backend** | Node.js + Express in `server/` |
| **Database** | SQLite via Node.js built-in `node:sqlite` (`server/db/eventora.db`) |
| **Auth** | JWT (Bearer token in sessionStorage) + bcrypt passwords |

## API endpoints

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/events`, `GET /api/events/:id`, `POST /api/events`, `PUT /api/events/:id`
- `POST /api/events/:id/register`, `DELETE /api/registrations/:id`
- `GET /api/categories`, `GET /api/departments`
- `GET /api/admin/stats`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/role`

## localStorage fallback (optional)

Set `mode: 'local'` in `public/js/config/api.config.js` to use the offline demo without a backend. Demo users are **not** seeded in API mode.

## Project structure

```
server/           Express REST API + SQLite
public/
  js/
    config/       api.config.js
    core/         api.js, auth.js, init.js
    services/     auth, event, registration, admin, …
  events/         Public event browse
  student/        Student portal
  organizer/      Organizer portal
  admin/          Admin portal
```

## Deploy

- **Frontend:** static deploy of `public/` (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md))
- **Backend:** deploy `server/` to any Node.js host; set `JWT_SECRET`, `CORS_ORIGIN`, and `DB_PATH`

## Breaking changes from localStorage version

- **No demo accounts** — you must register real users via the API.
- **Data is server-side** — shared across browsers and users; persists in SQLite.
- **Requires running the API** — frontend defaults to API mode; pages load data asynchronously.
- **Auth uses JWT** — token stored in sessionStorage (cleared when tab closes).
- **Role promotion** — first user is admin; use Admin → Users to assign organizer role.
