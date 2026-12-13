import { io } from "next/cache";
import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { Search, UserPlus } from "lucide-react";
import { setCardIssued } from "@/app/actions";
import { PageHeader } from "@/components/page-header";
import { RemindLink } from "@/components/remind-link";
import { PaidBar, StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type ContributorRow, getContributors, getEvent } from "@/lib/data";
import { usesSides } from "@/lib/events";
import { can } from "@/lib/roles";
import { CARD_TYPES, formatAmount, initials } from "@/lib/format";
import { cn } from "@/lib/utils";

type Filter = "all" | "paid" | "partial" | "unpaid" | "owing";

const TABS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "paid", label: "Paid" },
  { id: "partial", label: "Partial" },
  { id: "unpaid", label: "Not paid" },
];

type Params = { status?: string; side?: string; q?: string };

function matches(c: ContributorRow, filter: Filter, side: string, q: string) {
  if (filter === "owing" && c.balance <= 0) return false;
  if (filter !== "all" && filter !== "owing" && c.status !== filter) return false;
  if ((side === "bride" || side === "groom") && c.side !== side) return false;
  if (q) {
    const needle = q.toLowerCase();
    const phone = c.phone.replace(/\D/g, "");
    if (!c.name.toLowerCase().includes(needle) && !(needle.replace(/\D/g, "") && phone.includes(needle.replace(/\D/g, "")))) {
      return false;
    }
  }
  return true;
}

function hrefFor(params: Params, status: Filter) {
  const next = new URLSearchParams();
  if (status !== "all") next.set("status", status);
  if (params.side) next.set("side", params.side);
  if (params.q) next.set("q", params.q);
  const qs = next.toString();
  return qs ? `/contributors?${qs}` : "/contributors";
}

function CardState({ c, canIssue }: { c: ContributorRow; canIssue: boolean }) {
  if (!c.card_type) return <span className="text-muted-foreground">—</span>;
  const ready = c.status === "paid";
  if (!canIssue) {
    return (
      <div>
        <div>{CARD_TYPES[c.card_type]}</div>
        <div className="text-xs text-muted-foreground">
          {c.card_issued ? "Issued" : ready ? "Ready to issue" : "On hold until paid"}
        </div>
      </div>
    );
  }
  return (
    <div>
      <div>{CARD_TYPES[c.card_type]}</div>
      {c.card_issued ? (
        <form action={setCardIssued} className="text-xs text-muted-foreground">
          <input type="hidden" name="contributor_id" value={c.id} />
          <input type="hidden" name="issued" value="0" />
          Issued ·{" "}
          <button type="submit" className="underline-offset-2 hover:underline">
            undo
          </button>
        </form>
      ) : ready ? (
        <form action={setCardIssued}>
          <input type="hidden" name="contributor_id" value={c.id} />
          <input type="hidden" name="issued" value="1" />
          <button type="submit" className="text-xs font-medium text-primary underline-offset-2 hover:underline">
            Ready · mark issued
          </button>
        </form>
      ) : (
        <div className="text-xs text-muted-foreground">On hold until paid</div>
      )}
    </div>
  );
}

async function ContributorList({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  await io();
  const filter: Filter = (["paid", "partial", "unpaid", "owing"] as const).find((s) => s === params.status) ?? "all";
  const side = params.side ?? "";
  const q = (params.q ?? "").trim();

  const [everyone, event] = await Promise.all([getContributors(), getEvent()]);
  const showSides = usesSides(event.type);
  const canRecord = can(event.role, "money:record");
  const canIssue = can(event.role, "card:issue");
  const scoped = everyone.filter((c) => matches(c, "all", side, q));
  const rows = everyone.filter((c) => matches(c, filter, side, q));
  const counts: Record<Filter, number> = {
    all: scoped.length,
    paid: scoped.filter((c) => c.status === "paid").length,
    partial: scoped.filter((c) => c.status === "partial").length,
    unpaid: scoped.filter((c) => c.status === "unpaid").length,
    owing: scoped.filter((c) => c.balance > 0).length,
  };
  const tabs = filter === "owing" ? [...TABS, { id: "owing" as const, label: "With a balance" }] : TABS;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter by status" className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {tabs.map((tab) => (
            <Link
              key={tab.id}
              href={hrefFor(params, tab.id)}
              aria-current={tab.id === filter ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium",
                tab.id === filter ? "bg-card shadow-sm" : "text-foreground/80 hover:text-foreground",
              )}
            >
              {tab.label} <span className="font-normal text-muted-foreground">{counts[tab.id]}</span>
            </Link>
          ))}
        </nav>
        <Form action="/contributors" className="flex flex-wrap gap-2">
          {filter !== "all" ? <input type="hidden" name="status" value={filter} /> : null}
          <label className="relative block">
            <span className="sr-only">Search name or phone</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search name or phone"
              className="h-10 w-60 bg-card pl-9"
            />
          </label>
          {showSides ? (
            <label className="flex h-10 items-center gap-1.5 rounded-lg border bg-card px-3 text-sm">
              <span className="text-muted-foreground">Side</span>
              <select name="side" defaultValue={side} className="bg-transparent outline-none">
                <option value="">Both</option>
                <option value="bride">Bride</option>
                <option value="groom">Groom</option>
              </select>
            </label>
          ) : null}
          <Button type="submit" variant="outline" className="h-10 px-4">
            Apply
          </Button>
        </Form>
      </div>

      {rows.length === 0 ? (
        <Card className="items-center px-6 py-12 text-center">
          <p className="text-muted-foreground">
            {everyone.length === 0 ? "No contributors yet." : "Nobody matches these filters."}
          </p>
          {everyone.length === 0 ? (
            <Button asChild>
              <Link href="/contributors/new">Add the first contributor</Link>
            </Button>
          ) : null}
        </Card>
      ) : (
        <>
          {/* Phones: one card per person */}
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((c) => (
              <li key={c.id}>
                <Card size="sm" className="gap-3 px-1">
                  <div className="flex items-start gap-3 px-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                      {initials(c.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{c.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.phone || "No phone"} · by {c.owner_name ?? "—"}
                      </div>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                  <dl className="grid grid-cols-3 gap-2 px-3 text-sm">
                    <div>
                      <dt className="text-xs text-muted-foreground">Pledged</dt>
                      <dd className="tabular-nums">{formatAmount(c.pledged)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Paid</dt>
                      <dd className="tabular-nums">{formatAmount(c.paid)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Balance</dt>
                      <dd className="font-semibold tabular-nums">{formatAmount(c.balance)}</dd>
                    </div>
                  </dl>
                  <div className="flex gap-2 px-3 empty:hidden">
                    {canRecord ? (
                      <Button asChild variant="outline" size="lg" className="flex-1">
                        <Link href={`/payments/new?contributor=${c.id}`}>Record payment</Link>
                      </Button>
                    ) : null}
                    <RemindLink contributor={c} event={event} size="lg" />
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          {/* Larger screens: table */}
          <Card className="hidden gap-0 py-0 md:flex">
            <Table className="min-w-[880px]">
              <TableHeader className="bg-sidebar">
                <TableRow>
                  <TableHead className="w-[26%] pl-4">Contributor</TableHead>
                  <TableHead className="w-[10%]">{showSides ? "Side" : "Relation"}</TableHead>
                  <TableHead className="w-[14%]">Card</TableHead>
                  <TableHead className="w-[11%] text-right">Pledged</TableHead>
                  <TableHead className="w-[11%] text-right">Paid</TableHead>
                  <TableHead className="w-[11%] text-right">Balance</TableHead>
                  <TableHead className="w-[17%] pr-4 pl-4">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                          {initials(c.name)}
                        </span>
                        <div>
                          {canRecord ? (
                            <Link href={`/payments/new?contributor=${c.id}`} className="font-medium hover:underline">
                              {c.name}
                            </Link>
                          ) : (
                            <span className="font-medium">{c.name}</span>
                          )}
                          <div className="text-xs text-muted-foreground">
                            {c.phone || "No phone"} · by {c.owner_name ?? "—"}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {showSides ? (
                        <>
                          {c.side === "bride" ? "Bride" : c.side === "groom" ? "Groom" : "—"}
                          {c.relation ? <div className="text-xs text-muted-foreground">{c.relation}</div> : null}
                        </>
                      ) : (
                        c.relation || "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <CardState c={c} canIssue={canIssue} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatAmount(c.pledged)}</TableCell>
                    <TableCell className="text-right tabular-nums">{c.paid ? formatAmount(c.paid) : "—"}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">
                      {c.balance ? formatAmount(c.balance) : "—"}
                    </TableCell>
                    <TableCell className="pr-4 pl-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-col gap-1.5">
                          <StatusBadge status={c.status} />
                          <PaidBar status={c.status} paid={c.paid} pledged={c.pledged} />
                        </div>
                        <RemindLink contributor={c} event={event} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="border-t px-4 py-3 text-[13px] text-muted-foreground">
              Showing {rows.length} of {everyone.length}
            </div>
          </Card>
        </>
      )}
    </>
  );
}

export default function ContributorsPage({ searchParams }: PageProps<"/contributors">) {
  return (
    <>
      <PageHeader title="Contributors" description="Everyone who pledged or gave, and what they still owe.">
        <Button asChild size="lg">
          <Link href="/contributors/new">
            <UserPlus aria-hidden />
            Add contributor
          </Link>
        </Button>
      </PageHeader>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <ContributorList searchParams={searchParams as Promise<Params>} />
      </Suspense>
    </>
  );
}
