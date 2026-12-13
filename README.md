# Wedds

Track wedding pledges (ahadi) and contributions: who promised what, who has paid, who still owes, and who on the committee follows up with them. Amounts are in Tanzanian shillings.

## What it does

- **Dashboard**: target, pledged, collected and outstanding totals, progress to target, money collected per week, recent payments, and the largest unpaid balances.
- **Contributors**: everyone with their pledge, amount paid, balance and status (Paid, Partial, Not paid). Filter by status or side, and search by name or phone. Invitation cards show as ready to issue once a pledge is fully paid.
- **Record payment**: pick the person, the amount and the method (M-Pesa, Mixx by Yas, Airtel Money, HaloPesa, cash or bank). A preview shows their new balance and the thank-you message.
- **Receipts**: each payment gets a printable receipt and a Kiswahili thank-you you can send by WhatsApp or SMS with one tap.
- **Reminders**: the Remind button opens WhatsApp with a polite Kiswahili reminder of the balance already typed in.
- Works on phones: the sidebar becomes a bottom tab bar.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:3330. The port is fixed to 3330 in the `dev` and `start` scripts in `package.json` (and in `.claude/launch.json` for the Claude preview), so it never collides with other apps on 3000 or 3001.

Data is kept in a SQLite file at `data/wedds.db`, using the SQLite built into Node.js (version 22.13 or newer), so no database server is needed. The first run fills it with sample data so the screens have something to show.

To start again from the sample data, stop the server and delete the database:

```bash
npm run db:reset
```

To start with no sample data, delete the database and start with `WEDDS_SAMPLE_DATA=0`:

```bash
npm run db:reset && WEDDS_SAMPLE_DATA=0 npm run dev
```

Set `WEDDS_DB` to keep the database file somewhere else.

## Postgres (in progress)

The app is moving from SQLite to Postgres with Prisma. Postgres runs in Docker; the app itself still runs on your machine.

```bash
npm run db:up   # start Postgres and wait until it is healthy
```

It listens on `localhost:5442` (5432 is often taken by a local Postgres; change `POSTGRES_PORT` and `DATABASE_URL` to move it). Data lives in the `wedds_postgres-data` Docker volume, so it survives restarts.

### Environment variables

There is no `.env` file. The variables live in the `env` block of [.claude/settings.json](.claude/settings.json), which Claude Code sets for every command it runs in this project (Prisma, docker compose, `npm run dev` from a shell). The Claude preview server does not read that block, so the variables the app needs at runtime (`DATABASE_URL`) are also repeated in the `env` of [.claude/launch.json](.claude/launch.json).

| Variable | Default | Used by |
|---|---|---|
| `POSTGRES_USER` | `wedds` | docker-compose |
| `POSTGRES_PASSWORD` | `wedds` | docker-compose |
| `POSTGRES_DB` | `wedds` | docker-compose |
| `POSTGRES_PORT` | `5442` | docker-compose (host port) |
| `DATABASE_URL` | `postgresql://wedds:wedds@localhost:5442/wedds?schema=public` | Prisma and the app |

Outside Claude Code, export the same variables in your shell before running the scripts. Add any new variable to `.claude/settings.json`, to `.claude/launch.json` if the app reads it, and to this table.

| Script | What it does |
|---|---|
| `npm run db:up` | Start Postgres |
| `npm run db:down` | Stop it (data is kept) |
| `npm run db:logs` | Follow the Postgres logs |
| `npm run db:psql` | Open a `psql` shell |
| `npm run db:migrate` | Apply migrations, or create one after editing `prisma/schema.prisma` |
| `npm run db:studio` | Browse the data in Prisma Studio |

The schema is in [prisma/schema.prisma](prisma/schema.prisma). The Prisma client is generated into `generated/prisma` on `npm install` (it is git-ignored). After pulling, run `npm run db:migrate` to bring your database up to date.

How the data is organised:

- A **Tenant** (workspace) owns **Events** (wedding, send-off, kitchen party…). Signing up creates a personal tenant and a first event.
- Each event has a committee of **EventMembers** with a role (owner, admin, treasurer, member), and **Contributors** with their **Pledges** and **Payments**.
- Every row carries `tenantId`, and child rows reference their parent through `(id, tenantId)`, so the database rejects data that crosses tenants.
- Totals, balances and statuses are always calculated from pledges and payments, never stored.
- The database also rejects zero or negative amounts, phone numbers not in `+255…` form, and the same M-Pesa or bank reference recorded twice in one event.

## Accounts

People sign in with their phone number and a password; there are no SMS codes yet. Postgres must be running (`npm run db:up`) for sign-in to work.

- **Create an account** at `/sign-up`. It asks for your name, phone number and password, and your first event (type, name and date). In one step it creates your account, a personal workspace (tenant) that you own, and the event with you as its owner.
- **Sign in** at `/sign-in`. A phone number can be typed as `0754 123 456`, `754123456` or `+255 754 123 456`; it is stored as `+255754123456`.
- Every app page and every action needs a signed-in user. Signed-out visitors are sent to the sign-in page and back to where they were going afterwards.
- Passwords are hashed with scrypt. The session cookie holds a random token; the database keeps only its SHA-256 hash, so a leaked database cannot be used to sign in. Sessions last 30 days, and signing out deletes them.

For now the sidebar shows your event, but the contributors and payments pages still read the SQLite sample data. Moving them onto your event in Postgres is the next step.

## Stack

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, and shadcn/ui with the [Stillwater](https://tweakcn.com/r/themes/cmosbagdm000004ju5t9v43tb) theme.
