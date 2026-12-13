import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { Plus, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { RemindLink } from "@/components/remind-link";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getContributors, getEvent, getPayments, getSummary, getWeeklyCollections } from "@/lib/data";
import { eventNoun } from "@/lib/events";
import { can } from "@/lib/roles";
import {
  PAYMENT_METHODS,
  SIDES,
  daysUntil,
  formatAmount,
  formatCompact,
  formatShortDate,
  initials,
} from "@/lib/format";

function pct(part: number, whole: number) {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

function Stat({ label, value, note, tone }: { label: string; value: string; note: string; tone?: string }) {
  return (
    <Card size="sm" className="px-1 py-4">
      <CardContent className="flex flex-col gap-1.5">
        <span className="text-[13px] text-muted-foreground">{label}</span>
        <span className={`text-2xl font-semibold tracking-tight tabular-nums ${tone ?? ""}`}>{value}</span>
        <span className="text-xs text-muted-foreground">{note}</span>
      </CardContent>
    </Card>
  );
}

async function Overview() {
  await io();
  const s = await getSummary();
  const days = daysUntil(s.event.event_date);
  const noun = eventNoun(s.event.type);
  const goal = Math.max(s.target, s.pledged);
  const collectedPct = pct(s.collected, goal);
  const unpaidPct = pct(s.outstanding, goal);
  const remainingPct = Math.max(0, 100 - collectedPct - unpaidPct);

  return (
    <>
      <p className="-mt-4 text-[15px] text-muted-foreground">
        {days > 0 ? `${days} ${days === 1 ? "day" : "days"} to the ${noun}` : days === 0 ? `The ${noun} is today` : `The ${noun} has passed`}
        {" · "}
        {s.people} contributors
      </p>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label="Budget target" value={formatAmount(s.target)} note="TZS" />
        <Stat
          label="Pledged"
          value={formatAmount(s.pledged)}
          note={s.target ? `${pct(s.pledged, s.target)}% of target` : `${s.people} people`}
        />
        <Stat
          label="Collected"
          value={formatAmount(s.collected)}
          note={`${pct(s.collected, s.pledged)}% of pledges · +${formatAmount(s.collectedThisWeek)} this week`}
          tone="text-[oklch(0.45_0.0887_163.87)]"
        />
        <Stat
          label="Outstanding"
          value={formatAmount(s.outstanding)}
          note={`owed by ${s.withBalance} ${s.withBalance === 1 ? "person" : "people"}`}
          tone="text-destructive"
        />
      </section>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="font-semibold">Progress to target</CardTitle>
          <div className="flex flex-wrap gap-4 text-[13px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] bg-primary" /> Collected {collectedPct}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] bg-chart-2" /> Pledged, not paid {unpaidPct}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] border bg-muted" /> Still to raise {remainingPct}%
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div
            role="img"
            aria-label={`Collected ${collectedPct}%, pledged but unpaid ${unpaidPct}%, still to raise ${remainingPct}%`}
            className="flex h-3.5 overflow-hidden rounded-full bg-muted"
          >
            <div className="bg-primary" style={{ width: `${collectedPct}%` }} />
            <div className="bg-chart-2" style={{ width: `${unpaidPct}%` }} />
          </div>
        </CardContent>
      </Card>
    </>
  );
}

async function WeeklyChart() {
  await io();
  const weeks = await getWeeklyCollections(8);
  const max = Math.max(1, ...weeks.map((w) => w.total));
  return (
    <Card className="min-w-0 flex-1 basis-[380px]">
      <CardHeader>
        <CardTitle className="font-semibold">Collected per week</CardTitle>
        <CardDescription>TZS, last 8 weeks</CardDescription>
      </CardHeader>
      <CardContent>
        <ul
          aria-label="Money collected per week"
          className="flex h-48 items-end gap-2 border-b pb-px sm:gap-3"
        >
          {weeks.map((w, i) => (
            <li key={w.start} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[11px] text-muted-foreground tabular-nums">{formatCompact(w.total)}</span>
              <div
                className={`w-full max-w-9 rounded-t-md ${i === weeks.length - 1 ? "bg-primary" : "bg-chart-2"}`}
                style={{ height: `${Math.max(2, Math.round((w.total / max) * 150))}px` }}
              />
              <span className="sr-only">
                Week of {formatShortDate(w.start)}: {formatAmount(w.total)} TZS
              </span>
            </li>
          ))}
        </ul>
        <div aria-hidden className="mt-2 flex gap-2 sm:gap-3">
          {weeks.map((w) => (
            <span key={w.start} className="flex-1 text-center text-[11px] text-muted-foreground">
              {formatShortDate(w.start)}
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

async function RecentPayments() {
  await io();
  const payments = await getPayments(5);
  return (
    <Card className="min-w-0 flex-1 basis-[380px]">
      <CardHeader>
        <CardTitle className="font-semibold">Recent payments</CardTitle>
        <CardAction>
          <Link href="/payments" className="text-[13px] text-primary hover:underline">
            View all
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3.5">
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
        ) : (
          payments.map((p) => (
            <Link key={p.id} href={`/payments/${p.id}`} className="flex items-center gap-3 rounded-md">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                {initials(p.contributor_name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{p.contributor_name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {PAYMENT_METHODS[p.method]}
                  {p.reference ? ` · ${p.reference}` : ""} · {formatShortDate(p.paid_on)}
                </span>
              </span>
              <span className="font-semibold whitespace-nowrap text-[oklch(0.45_0.0887_163.87)] tabular-nums">
                +{formatAmount(p.amount)}
              </span>
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  );
}

async function FollowUps() {
  await io();
  const [contributors, event] = await Promise.all([getContributors(), getEvent()]);
  const owing = contributors.filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance);
  const canRecord = can(event.role, "money:record");
  return (
    <Card className="gap-0 pb-0">
      <CardHeader className="pb-3">
        <CardTitle className="font-semibold">Follow up this week</CardTitle>
        <CardDescription>Largest unpaid balances</CardDescription>
        <CardAction>
          <Link href="/contributors?status=owing" className="text-[13px] text-primary hover:underline">
            All {owing.length} with a balance
          </Link>
        </CardAction>
      </CardHeader>
      {owing.length === 0 ? (
        <p className="px-4 pb-4 text-sm text-muted-foreground">Everyone has paid their pledge.</p>
      ) : (
        <Table className="min-w-[680px]">
          <TableHeader className="bg-sidebar">
            <TableRow>
              <TableHead className="pl-4">Contributor</TableHead>
              <TableHead>Follow-up by</TableHead>
              <TableHead className="text-right">Pledged</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead>Last payment</TableHead>
              <TableHead className="pr-4 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {owing.slice(0, 6).map((c) => (
              <TableRow key={c.id}>
                <TableCell className="pl-4">
                  <div className="font-medium">{c.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {[c.side ? SIDES[c.side] : "", c.relation].filter(Boolean).join(" · ")}
                  </div>
                </TableCell>
                <TableCell>{c.owner_name ?? "—"}</TableCell>
                <TableCell className="text-right tabular-nums">{formatAmount(c.pledged)}</TableCell>
                <TableCell
                  className={`text-right font-semibold tabular-nums ${c.paid > 0 ? "text-[oklch(0.5_0.1_70)]" : "text-destructive"}`}
                >
                  {formatAmount(c.balance)}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {c.last_paid_on ? formatShortDate(c.last_paid_on) : "Never"}
                </TableCell>
                <TableCell className="pr-4">
                  <div className="flex justify-end gap-2">
                    {canRecord ? (
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/payments/new?contributor=${c.id}`}>Record</Link>
                      </Button>
                    ) : null}
                    <RemindLink contributor={c} event={event} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  );
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-xl bg-muted ${className}`} />;
}

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Contributions">
        <Button asChild variant="outline" size="lg">
          <Link href="/contributors/new">
            <UserPlus aria-hidden />
            Add contributor
          </Link>
        </Button>
        <Button asChild size="lg">
          <Link href="/payments/new">
            <Plus aria-hidden />
            Record payment
          </Link>
        </Button>
      </PageHeader>

      <Suspense
        fallback={
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-28" />
              ))}
            </div>
            <Skeleton className="h-24" />
          </>
        }
      >
        <Overview />
      </Suspense>

      <div className="flex flex-wrap gap-4">
        <Suspense fallback={<Skeleton className="h-80 flex-1 basis-[380px]" />}>
          <WeeklyChart />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-80 flex-1 basis-[380px]" />}>
          <RecentPayments />
        </Suspense>
      </div>

      <Suspense fallback={<Skeleton className="h-96" />}>
        <FollowUps />
      </Suspense>
    </>
  );
}
