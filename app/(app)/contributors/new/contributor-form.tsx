"use client";

import { useActionState } from "react";
import Link from "next/link";
import { type FormState, createContributor } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { CommitteeMember } from "@/lib/data";
import { CARD_TYPES, SIDES } from "@/lib/format";
import { cn } from "@/lib/utils";
import { submitWithoutReset } from "@/lib/submit-without-reset";

const fieldClass =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function ContributorForm({
  committee,
  showSides,
  canRecord,
  thenPay: thenPayRequested,
}: {
  committee: CommitteeMember[];
  showSides: boolean;
  canRecord: boolean;
  thenPay: boolean;
}) {
  const thenPay = thenPayRequested && canRecord;
  const [state, formAction, pending] = useActionState<FormState, FormData>(createContributor, {});

  return (
    <form action={formAction} onSubmit={submitWithoutReset(formAction)} className="max-w-2xl">
      <Card className="px-2 py-6 md:px-3">
        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" name="name" required autoComplete="off" className="h-11 bg-card" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                placeholder="0754 123 456"
                className="h-11 bg-card"
              />
            </div>
          </div>

          {showSides ? (
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Side</legend>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(SIDES) as (keyof typeof SIDES)[]).map((side, i) => (
                  <label
                    key={side}
                    className={cn(
                      "flex h-11 cursor-pointer items-center justify-center rounded-lg border bg-card px-3 text-sm font-medium hover:bg-muted",
                      "has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                    )}
                  >
                    <input type="radio" name="side" value={side} defaultChecked={i === 0} className="sr-only" />
                    {SIDES[side]}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="relation">Relationship</Label>
              <Input id="relation" name="relation" placeholder="e.g. Uncle, Colleague, Church" className="h-11 bg-card" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="owner_id">Follow-up by</Label>
              <select id="owner_id" name="owner_id" className={fieldClass} defaultValue="">
                <option value="">Nobody yet</option>
                {committee.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="pledge">Pledge (ahadi)</Label>
              <div className="flex h-11 items-center gap-2 rounded-lg border border-input bg-card px-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
                <span className="text-sm text-muted-foreground">TZS</span>
                <input
                  id="pledge"
                  name="pledge"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Leave empty if they haven’t pledged"
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="card_type">Invitation card</Label>
              <select id="card_type" name="card_type" className={fieldClass} defaultValue="">
                <option value="">No card</option>
                {(Object.keys(CARD_TYPES) as (keyof typeof CARD_TYPES)[]).map((card) => (
                  <option key={card} value={card}>
                    {CARD_TYPES[card]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="note">Note</Label>
            <Textarea id="note" name="note" rows={2} className="bg-card" />
          </div>

          {state.error ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 border-t pt-5">
            {/* The first submit button in the DOM is the one Enter presses. */}
            {thenPay ? null : (
              <Button type="submit" name="then" value="list" disabled={pending} className="order-last h-11 px-5">
                {pending ? "Saving…" : "Save contributor"}
              </Button>
            )}
            <Button asChild variant="outline" className="h-11 px-5">
              <Link href="/contributors">Cancel</Link>
            </Button>
            {canRecord ? (
              <Button
                type="submit"
                name="then"
                value="pay"
                variant={thenPay ? "default" : "outline"}
                disabled={pending}
                className="h-11 px-5"
              >
                Save and record payment
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
