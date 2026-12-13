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

Then open http://localhost:3000.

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
cp .env.example .env   # first time only
npm run db:up          # start Postgres and wait until it is healthy
```

It listens on `localhost:5442` (5432 is often taken by a local Postgres; change `POSTGRES_PORT` and `DATABASE_URL` in `.env` to move it). Data lives in the `wedds_postgres-data` Docker volume, so it survives restarts.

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

- A **Tenant** (workspace) owns **Events** (wedding, send-off, kitchen party…). Signing up will create a personal tenant and a first event.
- Each event has a committee of **EventMembers** with a role (owner, admin, treasurer, member), and **Contributors** with their **Pledges** and **Payments**.
- Every row carries `tenantId`, and child rows reference their parent through `(id, tenantId)`, so the database rejects data that crosses tenants.
- Totals, balances and statuses are always calculated from pledges and payments, never stored.
- The database also rejects zero or negative amounts, phone numbers not in `+255…` form, and the same M-Pesa or bank reference recorded twice in one event.

## Before putting it online

There is no sign-in yet: anyone who can open the app can see and change everything. Add authentication before deploying it anywhere public.

## Stack

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, and shadcn/ui with the [Stillwater](https://tweakcn.com/r/themes/cmosbagdm000004ju5t9v43tb) theme.
