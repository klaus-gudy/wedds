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

The data lives in Postgres, so start it first (see below). On a fresh database:

```bash
cp .env.example .env   # first time only
npm run db:up          # start Postgres
npm run db:migrate     # create the tables
npm run db:seed        # optional: a demo account with a sample wedding
```

The demo account signs in with phone `0712 400 100` and password `karibu-wedds-demo` (set in [prisma/seed.ts](prisma/seed.ts), for local use only). Seeding again does nothing once the demo account exists.

The old SQLite file under `data/` is no longer read; the code for it is removed in the next step.

## Postgres

The app keeps its data in Postgres, through Prisma. Postgres runs in Docker; the app itself still runs on your machine.

```bash
cp .env.example .env   # first time only
npm run db:up          # start Postgres and wait until it is healthy
```

It listens on `localhost:5442` (5432 is often taken by a local Postgres; change `POSTGRES_PORT` and `DATABASE_URL` in `.env` to move it). Data lives in the `wedds_postgres-data` Docker volume, so it survives restarts.

### Environment variables

The variables live in `.env` (copied from [.env.example](.env.example), git-ignored). The same values are also in the `env` block of [.claude/settings.json](.claude/settings.json), so every command Claude Code runs in this project has them too.

| Variable | Default | Used by |
|---|---|---|
| `POSTGRES_USER` | `wedds` | docker-compose |
| `POSTGRES_PASSWORD` | `wedds` | docker-compose |
| `POSTGRES_DB` | `wedds` | docker-compose |
| `POSTGRES_PORT` | `5442` | docker-compose (host port) |
| `DATABASE_URL` | `postgresql://wedds:wedds@localhost:5442/wedds?schema=public` | Prisma and the app |

When you add a variable, put it in `.env.example`, `.env`, `.claude/settings.json` and this table.

| Script | What it does |
|---|---|
| `npm run db:up` | Start Postgres |
| `npm run db:down` | Stop it (data is kept) |
| `npm run db:logs` | Follow the Postgres logs |
| `npm run db:psql` | Open a `psql` shell |
| `npm run db:migrate` | Apply migrations, or create one after editing `prisma/schema.prisma` |
| `npm run db:seed` | Add the demo account and sample wedding |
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

## Events and roles

- One account can run several events. **Your events** (the event card in the sidebar, or the event name at the top on a phone) lists them: open another one, create a **New event**, or **Edit** the current one's date, venue, target and payment details.
- Everything you see and change belongs to the current event: its dashboard, contributors, payments and receipt numbers (RCPT-0001 onwards, per event). Other events' data can't be reached from it, even by pasting a link.
- Bride's and groom's sides are asked for only at weddings and engagements.
- Kiswahili messages name the event: "Kamati ya Harusi ya Neema & Baraka" for a wedding, the event name for others.

What each committee role can do:

| | Owner, Admin | Treasurer | Member |
|---|:-:|:-:|:-:|
| See the dashboard, contributors and payments | ✓ | ✓ | ✓ |
| Add contributors | ✓ | ✓ | ✓ |
| Record payments, mark cards issued | ✓ | ✓ | |
| Edit the event's details | ✓ | | |

The rules are in [lib/roles.ts](lib/roles.ts) and every action checks them on the server. Inviting people onto a committee comes next.

## Stack

Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, and shadcn/ui with the [Stillwater](https://tweakcn.com/r/themes/cmosbagdm000004ju5t9v43tb) theme.
