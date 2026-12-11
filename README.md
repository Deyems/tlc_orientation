# TLC 2026 — Orientation attendance

Public site that people use **at the TLC orientation** to mark their attendance. An orientation staff member then **confirms in the admin that the person is physically there**, and only then does the person's **QR pass** appear; the planning team scans it on **TLC outreach day** to accredit them. Everyone confirmed counts as "99% coming", so plans can be made for them and their axis.

This repository is **[`tlc_orientation`](https://github.com/Deyems/tlc_orientation)**. Records are viewed, searched, exported and scanned in the admin dashboard, a separate repository [`tlc_admin`](https://github.com/Deyems/tlc_admin) (pages **Orientation**, **Confirm attendance** and **Accreditation**).

One SQLite database is **shared** by this app, the registration site [`tlc_user`](https://github.com/Deyems/tlc_user) and the admin. What each app does, the user flows and a test checklist are in [PRODUCT.md](PRODUCT.md).

- Framework: Next.js 16 (App Router), React 19, Tailwind CSS 4, same look as the registration site
- Data: **SQLite** via Drizzle ORM and `@libsql/client`:
  - locally, a file beside the three app folders (`../tlc.db`), with no database server to install;
  - in production, one [Turso](https://turso.tech) database (hosted SQLite, free plan) shared with the registration site, because Vercel functions have no persistent disk.
- QR codes: `qrcode` (SVG on the page, PNG for the saved pass image)
- Runs on port **3002** in development

---

## How it works

```
Orientation day                                       Outreach day
───────────────                                       ────────────
participant opens this site                           volunteer opens admin → Accreditation
  → name, phone, email, unit (optional)                 → scans the participant's QR
  → "Waiting for confirmation" (/pass/<token>)          → "Accredited" ✓  (once per pass)
staff member opens admin → Confirm attendance           (unconfirmed passes are refused)
  → finds them, presses Confirm
participant's page turns into the QR pass (≤ 5 s)
  → saves it (image / link / screenshot)
```

### Pages

| Route | What it does |
|---|---|
| `/` | Attendance form: **full name**, **phone**, **email** (required) and **preferred unit** (optional: Welfare, Children, Medical, Prayer, Counselling, or no preference). If `ATTENDANCE_CODE` is set, it also asks for the **venue code** announced at orientation. Shows a short "how it works" list. |
| `/pass/[token]` | **Before staff confirm:** a *Waiting for confirmation* screen with the name and unit, no QR and no pass code. It re-checks every 5 seconds (`auto-refresh.tsx`: one indexed lookup per check, paused while the screen is off, stops after 30 minutes with a **Check now** button) and turns into the pass once confirmed. **After:** the participant's pass: name, unit, **QR code**, and the pass code in text (e.g. `TLC-7KQ4-M2XP`) to read out if a QR won't scan. **Save pass image** draws a 1080×1440 PNG (on phones it opens the share sheet, so the pass can be saved to Photos or sent on WhatsApp); **Save link** shares or copies the page URL. After accreditation it shows "Accredited <time>". |
| `/find` | **Find my pass**: email + phone → reopens the pass (or the waiting screen). |

### Rules

- **One attendance per email.** Emails are trimmed and lower-cased, and a unique index enforces this even when two submissions race.
- **No pass without staff confirmation.** The QR and pass code are only shown once `confirmed_at` is set (by an admin in tlc_admin), and the admin scanner refuses unconfirmed passes.
- **Submitting again is safe.** The same email with the same phone opens the original page ("Welcome back"): the pass, or the waiting screen. Phones count as the same when their last 10 digits match, so `0803 123 4567` = `+234 803 123 4567`. The same email with a different phone is refused with an explanation.
- **What the QR holds.** Only the short pass code (40 random bits, Crockford base32, so no I/L/O/U). The admin scanner looks the code up, so the QR itself reveals nothing.
- **The pass link.** It uses a separate 128-bit random token. Pass pages are `noindex` and send `Referrer-Policy: no-referrer`.

### Abuse protection

- Vercel **BotID** on the form and find-pass server actions (`src/instrumentation-client.ts`). It is only consulted on Vercel.
- A hidden **honeypot** field.
- **Rate limits**, stored in the shared `rate_limits` table:
  - Marking attendance: 300 per 10 minutes per network (a whole venue may share one Wi-Fi), and 10 per 10 minutes per email.
  - Find my pass: 60 per 15 minutes per network, and 8 per 15 minutes per email.
- **Optional venue code** (`ATTENDANCE_CODE`), so people can't mark attendance from home.
- **Security headers:** the same set as the registration site (HSTS, `X-Frame-Options`, `nosniff`, CSP and others).

---

## Project structure

```
src/
  instrumentation-client.ts      Vercel BotID (protects POST / and POST /find)
  app/
    layout.tsx, globals.css      fonts and theme (same palette as registration)
    page.tsx                     landing + form
    attendance-form.tsx          client form: validation, unit picker, honeypot
    actions.ts                   markAttendance, findPass (server actions)
    find/                        find-my-pass page + form
    pass/[token]/page.tsx        waiting screen, then the QR pass once confirmed (server-rendered SVG)
    pass/[token]/auto-refresh.tsx  re-checks the waiting screen every 5 s
    pass/[token]/pass-actions.tsx  save pass image / share link
    not-found.tsx
  components/                    site header, form Field
  db/
    schema.ts                    participants table (SOURCE OF TRUTH; admin keeps a copy)
    rate-limits.ts               shared rate_limits table (identical in all three repos)
    index.ts                     libSQL client + Drizzle
  lib/
    validation.ts                zod schemas, phone matching
    participants.ts              find / create (unique-email handling)
    codes.ts                     pass code + token generation
    settings.ts                  ATTENDANCE_CODE
    options.ts                   the unit list (edit freely)
    protection.ts                client IP, SQLite rate limiter, BotID check
drizzle/0000_init.sql            migration for a fresh database
drizzle/0001_confirm_attendance.sql  confirmed_at / confirmed_by (existing attendees marked confirmed)
scripts/seed.ts                  fake attendees for local testing (refuses remote databases)
```

### Database

`participants`

| Column | Notes |
|---|---|
| `id` | UUID |
| `code` | unique pass code, e.g. `TLC-7KQ4-M2XP` (in the QR) |
| `token` | unique pass-URL secret |
| `full_name` | |
| `email` | unique, lower-cased |
| `phone` | as entered |
| `unit` | preferred unit, or null for no preference |
| `created_at` | when they submitted the form (ms since epoch) |
| `confirmed_at` | when an orientation staff member (admin) confirmed they were there; **null = waiting, no QR** |
| `confirmed_by` | email of the admin who confirmed them (`before-confirmation-step` for people recorded before confirmation existed) |
| `accredited_at` | set by the admin scanner on outreach day |
| `accredited_by` | email of the admin or scanner account that accredited them |

`rate_limits` holds the rate-limit counters (key, window start, count). It is shared by all three apps and created on first use by `src/lib/protection.ts`.

The same database also holds `registrations`, owned by `tlc_user`. This repo owns **only** `participants`: `drizzle.config.ts` limits drizzle-kit to it (`tablesFilter`) and records migrations in `__drizzle_migrations_orientation`, so neither repo can touch the other's tables.

---

## Running locally

```bash
cp .env.example .env.local     # TURSO_DATABASE_URL=file:../tlc.db (a file beside the three app folders)
npm install
npm run db:push                # creates the participants table in ../tlc.db
npm run db:seed                # optional: 120 fake attendees (npm run db:seed -- 500 for more)
npm run dev                    # http://localhost:3002
```

The registration site and the admin dashboard use the same `../tlc.db`, so you can mark attendance here and see it in the admin straight away.

### Environment variables

| Name | Required | Purpose |
|---|---|---|
| `TURSO_DATABASE_URL` | yes | `file:../tlc.db` locally; the shared Turso URL (`libsql://…`) in production, the same in all three projects. |
| `TURSO_AUTH_TOKEN` | with Turso | Token from `turso db tokens create <db>`. |
| `ATTENDANCE_CODE` | no | One or more comma-separated venue codes; when set, the form requires one (case-insensitive). The home page is static, so redeploy after changing it. |

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js on port 3002 |
| `npm run db:push` | Apply `src/db/schema.ts` straight to the database (local development) |
| `npm run db:generate` | Write a SQL migration into `drizzle/` after a schema change |
| `npm run db:migrate` | Apply pending migrations (use this for Turso / production) |
| `npm run db:studio` | Browse the data |
| `npm run db:seed` | Fake attendees (local only) |
| `npm run typecheck`, `npm run lint` | Checks |

### Changing the unit list

Edit `UNITS` in `src/lib/options.ts`. Units are stored as text and the admin shows whatever is in the database, so the admin needs no change.

## Deploying

See [DEPLOYMENT.md](DEPLOYMENT.md). In short:
1. Create the shared Turso database, if registration hasn't already, and run `npm run db:migrate` here against it.
2. Import this repo as its own Vercel project.
3. Give it the same `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` as the other two projects.

## Testing notes

Tested in Chrome (desktop and a 390px phone viewport):
- **Validation.** Empty submit shows an error under each field and focuses the first. Errors clear as each field is fixed.
- **Marking attendance.** A valid submit leads to the waiting screen, with no QR and the pass code nowhere in the page's HTML.
- **Staff confirmation (with tlc_admin).** After **Confirm** in the admin, the waiting screen turned into the pass by itself 1.5–4.5 s later. The admin scanner refused the pass before confirmation ("Not confirmed at orientation") and accredited it after. Undoing the confirmation brings the waiting screen back on reload. Resubmitting while waiting shows "still waiting".
- **Migration.** `0001_confirm_attendance.sql` on a copy of the database: all 125 existing attendees were marked confirmed (with their original time), an old pass still accredited, and running it again changed nothing.
- **Resubmitting.** The same email and phone in another format returns the same pass. The same email with a different phone is refused.
- **Find my pass.** A wrong phone shows a generic message; the correct one opens the same pass.
- **Venue code.** It is required when set, a wrong code is refused, and matching ignores case.
- **Pass pages.** An invalid token returns 404. Pass pages send `no-referrer` and `noindex`.
- **Pass image.** The saved pass image downloads and renders correctly.

When testing a production build locally (`next build && next start`), BotID's client script has no Vercel backend, so form submissions stall. Use `npm run dev` locally; on Vercel it works without configuration.
