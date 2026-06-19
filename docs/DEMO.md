# Eventora — 5-Minute Demo Script

Use after `npx serve public`. Clear localStorage first for a fresh seed (or remove `eventora_seeded_v2` key).

## Demo credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@eventora.demo | demo123 |
| Organizer | organizer@eventora.demo | demo123 |
| Student | student@eventora.demo | demo123 |

> Passwords use a demo-only client-side hash. Not secure for production.

## Minute 0–1: Public discovery

1. Open homepage — browse features.
2. Go to **Events** — filter by category (Hackathon), department (CS), search "AI".
3. Open **AI Hackathon 2026** — countdown, seat badge, metadata.

## Minute 1–2: Student registration

1. Sign in as **student@eventora.demo**.
2. Register for an event with available seats (e.g. Robotics Showcase).
3. Show notification bell (🔔).
4. Open **My Tickets** — QR code and ticket ID `EVT-…`.

## Minute 2–3: Waitlist (optional)

1. Try **Intro to Web Development** (full) — join waitlist.
2. Cancel a confirmed registration to trigger waitlist auto-promote + email stub toast.

## Minute 3–4: Organizer

1. Sign in as **organizer@eventora.demo**.
2. **Dashboard** — live registration counts.
3. **Create event** or **My Events** → edit — publish toggle.
4. **Attendees** — filter status, **Export CSV**.
5. **Scanner** — manual ticket ID check-in (camera on HTTPS).

## Minute 4–5: Admin

1. Sign in as **admin@eventora.demo**.
2. **Dashboard** KPIs.
3. **Users** — change a user role (last-admin protection blocks demoting sole admin).
4. **Events** — toggle featured.
5. **Analytics** — Chart.js trends.
6. **Audit log** — role change entry.

## Bonus (30 sec)

- **Calendar** (FullCalendar), **Favorites**, **Certificate** after check-in.
- Toggle **dark mode**.
- PWA install + offline static cache.

## Talking points

- Modular MPA with a service layer mirroring production backend design.
- Seat mutex for same-tab race safety (multi-tab limitation documented).
- No Firebase — full UX demo without backend costs.
