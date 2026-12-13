"use client";

import { useActionState } from "react";
import Link from "next/link";
import { type EventFormState, createEvent, updateEvent } from "@/app/(app)/events/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EventType } from "@/generated/prisma/enums";
import { EVENT_TYPES } from "@/lib/events";
import { formatAmount } from "@/lib/format";
import { submitWithoutReset } from "@/lib/submit-without-reset";

const fieldClass =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export type EventDefaults = {
  type: EventType;
  name: string;
  event_date: string;
  venue: string;
  target: number;
  payment_instructions: string;
};

export function EventForm({ mode, defaults }: { mode: "create" | "update"; defaults?: EventDefaults }) {
  const [state, formAction, pending] = useActionState<EventFormState, FormData>(
    mode === "create" ? createEvent : updateEvent,
    {},
  );
  return (
    <form action={formAction} onSubmit={submitWithoutReset(formAction)} className="max-w-2xl">
      <Card className="px-2 py-6 md:px-3">
        <CardContent className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="type">Type</Label>
              <select id="type" name="type" defaultValue={defaults?.type ?? "WEDDING"} className={fieldClass}>
                {Object.entries(EVENT_TYPES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="event_date">Date</Label>
              <Input
                id="event_date"
                name="event_date"
                type="date"
                required
                defaultValue={defaults?.event_date}
                className="h-11 bg-card"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Event name</Label>
              <Input
                id="name"
                name="name"
                required
                placeholder="e.g. Neema & Baraka"
                defaultValue={defaults?.name}
                className="h-11 bg-card"
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="venue">Venue</Label>
              <Input
                id="venue"
                name="venue"
                placeholder="e.g. Arusha"
                defaultValue={defaults?.venue}
                className="h-11 bg-card"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="target">Budget target</Label>
            <div className="flex h-11 items-center gap-2 rounded-lg border border-input bg-card px-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 sm:max-w-[calc(50%-0.5rem)]">
              <span className="text-sm text-muted-foreground">TZS</span>
              <input
                id="target"
                name="target"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                defaultValue={defaults?.target ? formatAmount(defaults.target) : ""}
                className="min-w-0 flex-1 bg-transparent text-sm tabular-nums outline-none"
              />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="payment_instructions">How to pay</Label>
            <Input
              id="payment_instructions"
              name="payment_instructions"
              placeholder="e.g. M-Pesa 0765 400 300 (Asha Mrema)"
              defaultValue={defaults?.payment_instructions}
              className="h-11 bg-card"
            />
            <p className="text-xs text-muted-foreground">Added to the WhatsApp reminders you send.</p>
          </div>

          {state.error ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {state.error}
            </p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 border-t pt-5">
            <Button type="submit" disabled={pending} className="order-last h-11 px-5">
              {pending ? "Saving…" : mode === "create" ? "Create event" : "Save changes"}
            </Button>
            <Button asChild variant="outline" className="h-11 px-5">
              <Link href="/events">Cancel</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
