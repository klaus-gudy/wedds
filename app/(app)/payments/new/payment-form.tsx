"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { type FormState, recordPayment } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CommitteeMember, ContributorRow, Wedding } from "@/lib/data";
import {
  CARD_TYPES,
  PAYMENT_METHODS,
  type PaymentMethod,
  formatAmount,
  initials,
  parseAmount,
} from "@/lib/format";
import { thankYouMessage } from "@/lib/messages";
import { cn } from "@/lib/utils";
import { submitWithoutReset } from "@/lib/submit-without-reset";

type Option = Pick<
  ContributorRow,
  "id" | "name" | "phone" | "pledged" | "paid" | "balance" | "card_type"
>;

const fieldClass =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function PaymentForm({
  contributors,
  committee,
  wedding,
  initialContributorId,
  today,
}: {
  contributors: Option[];
  committee: CommitteeMember[];
  wedding: Wedding;
  initialContributorId: number | null;
  today: string;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(recordPayment, {});
  const [contributorId, setContributorId] = useState<number | null>(initialContributorId);
  const selected = contributors.find((c) => c.id === contributorId) ?? null;
  const [amountText, setAmountText] = useState(
    selected && selected.balance > 0 ? formatAmount(selected.balance) : "",
  );
  const [method, setMethod] = useState<PaymentMethod>("mpesa");
  const treasurer = committee.find((m) => m.role === "treasurer") ?? committee[0];

  const amount = parseAmount(amountText);
  const validAmount = Number.isInteger(amount) && amount > 0 ? amount : 0;
  const paidAfter = (selected?.paid ?? 0) + validAmount;
  const pledged = selected?.pledged ?? 0;
  const done = pledged > 0 ? paidAfter >= pledged : validAmount > 0;
  const pctAfter = pledged > 0 ? Math.min(100, Math.round((paidAfter / pledged) * 100)) : 0;

  function pickContributor(id: number | null) {
    setContributorId(id);
    const next = contributors.find((c) => c.id === id);
    setAmountText(next && next.balance > 0 ? formatAmount(next.balance) : "");
  }

  const quick = selected
    ? [
        ...(selected.balance > 0 ? [{ label: `Full balance · ${formatAmount(selected.balance)}`, value: selected.balance }] : []),
        { label: "100,000", value: 100000 },
        { label: "50,000", value: 50000 },
      ]
    : [];

  const refLabel =
    method === "cash" ? "Receipt or note number" : method === "bank" ? "Bank reference" : "Transaction ID";

  return (
    <div className="flex flex-wrap items-start gap-6">
      <form action={formAction} onSubmit={submitWithoutReset(formAction)} className="min-w-0 flex-[999_1_520px]">
        <Card className="gap-6 px-2 py-6 md:px-3">
          <CardContent className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <Label htmlFor="contributor_id">Contributor</Label>
              <select
                id="contributor_id"
                name="contributor_id"
                required
                value={contributorId ?? ""}
                onChange={(e) => pickContributor(e.target.value ? Number(e.target.value) : null)}
                className={fieldClass}
              >
                <option value="">Choose a person…</option>
                {contributors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.balance > 0 ? ` — owes ${formatAmount(c.balance)}` : ""}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Not on the list?{" "}
                <Link href="/contributors/new?then=pay" className="text-primary hover:underline">
                  Add them first
                </Link>
              </p>
              {selected ? (
                <dl className="mt-1 grid grid-cols-3 gap-2">
                  {[
                    ["Pledged", formatAmount(selected.pledged), ""],
                    ["Paid so far", formatAmount(selected.paid), ""],
                    ["Balance", formatAmount(selected.balance), selected.balance > 0 ? "text-[oklch(0.5_0.1_70)]" : ""],
                  ].map(([label, value, tone]) => (
                    <div key={label} className="rounded-lg bg-sidebar px-3 py-2.5">
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd className={cn("mt-0.5 font-semibold tabular-nums", tone)}>{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="amount">Amount received</Label>
              <div className="flex h-13 items-center gap-2.5 rounded-lg border border-input bg-card px-3.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                <span className="text-sm font-medium text-muted-foreground">TZS</span>
                <input
                  id="amount"
                  name="amount"
                  inputMode="numeric"
                  autoComplete="off"
                  required
                  value={amountText}
                  onChange={(e) => setAmountText(e.target.value)}
                  onBlur={() => {
                    const n = parseAmount(amountText);
                    if (Number.isInteger(n) && n > 0) setAmountText(formatAmount(n));
                  }}
                  placeholder="0"
                  className="min-w-0 flex-1 bg-transparent text-xl font-semibold tabular-nums outline-none"
                />
              </div>
              {quick.length ? (
                <div className="flex flex-wrap gap-2">
                  {quick.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => setAmountText(formatAmount(q.value))}
                      className={cn(
                        "h-9 rounded-lg border px-3 text-[13px] font-medium",
                        validAmount === q.value
                          ? "border-primary bg-accent text-accent-foreground"
                          : "bg-card hover:bg-muted",
                      )}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">Payment method</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((id) => (
                  <label
                    key={id}
                    className={cn(
                      "flex h-11 cursor-pointer items-center justify-center rounded-lg border px-3 text-sm font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                      method === id ? "border-primary bg-accent text-accent-foreground" : "bg-card hover:bg-muted",
                    )}
                  >
                    <input
                      type="radio"
                      name="method"
                      value={id}
                      checked={method === id}
                      onChange={() => setMethod(id)}
                      className="sr-only"
                    />
                    {PAYMENT_METHODS[id]}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="reference">{refLabel}</Label>
                <Input id="reference" name="reference" placeholder="Optional" className="h-11 bg-card font-mono" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="paid_on">Date</Label>
                <Input id="paid_on" name="paid_on" type="date" required defaultValue={today} max={today} className="h-11 bg-card" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="received_by">Received by</Label>
                <select id="received_by" name="received_by" defaultValue={treasurer?.id ?? ""} className={fieldClass}>
                  {committee.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="note">Note</Label>
              <Textarea id="note" name="note" rows={2} placeholder="e.g. paid on behalf of his brother" className="bg-card" />
            </div>

            {state.error ? (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {state.error}
              </p>
            ) : null}

            <div className="flex flex-wrap justify-end gap-2 border-t pt-5">
              <Button asChild variant="outline" className="h-11 px-5">
                <Link href="/">Cancel</Link>
              </Button>
              <Button type="submit" disabled={pending} className="h-11 px-5">
                {pending ? "Saving…" : "Save payment"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">After this payment</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            {selected ? (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Paid</span>
                  <span className="font-semibold tabular-nums">
                    {formatAmount(paidAfter)}
                    {pledged ? ` / ${formatAmount(pledged)}` : ""}
                  </span>
                </div>
                {pledged ? (
                  <div aria-hidden className="h-2 rounded-full bg-muted">
                    <div
                      className={cn("h-2 rounded-full", done ? "bg-chart-4" : "bg-chart-5")}
                      style={{ width: `${pctAfter}%` }}
                    />
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <span className="font-medium">
                    {done
                      ? "Paid in full"
                      : `Partial · ${formatAmount(Math.max(0, pledged - paidAfter))} left`}
                  </span>
                </div>
                {selected.card_type ? (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Card</span>
                    <span className="font-medium">
                      {CARD_TYPES[selected.card_type]} · {done ? "ready to issue" : "on hold"}
                    </span>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="text-muted-foreground">Choose a contributor to see their balance.</p>
            )}
          </CardContent>
        </Card>

        {selected && validAmount > 0 ? (
          <Card>
            <CardHeader className="flex items-baseline justify-between">
              <CardTitle className="font-semibold">Thank-you message</CardTitle>
              <span className="text-xs text-muted-foreground">Kiswahili</span>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="flex size-6 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-accent-foreground">
                  {initials(selected.name)}
                </span>
                To {selected.phone || "no phone number"}
              </div>
              <p className="rounded-2xl rounded-bl-sm bg-accent px-3.5 py-3 text-sm leading-relaxed">
                {thankYouMessage({
                  name: selected.name,
                  amount: validAmount,
                  method,
                  pledged,
                  paidTotal: paidAfter,
                  wedding,
                })}
              </p>
              <p className="text-xs text-muted-foreground">
                After saving you can send it by WhatsApp or SMS with one tap.
              </p>
            </CardContent>
          </Card>
        ) : null}
      </aside>
    </div>
  );
}
