"use client";

import { useActionState } from "react";
import Link from "next/link";
import { type AuthFormState, signUp } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { EVENT_TYPES } from "@/lib/events";
import { PASSWORD_MIN_LENGTH } from "@/lib/password-rules";
import { submitWithoutReset } from "@/lib/submit-without-reset";

const selectClass =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export function SignUpForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(signUp, {});
  return (
    <form action={formAction} onSubmit={submitWithoutReset(formAction)} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Your name</Label>
        <Input id="name" name="name" autoComplete="name" required className="h-11 bg-card" />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">Phone number</Label>
        <Input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0754 123 456"
          required
          className="h-11 bg-card"
        />
        <p className="text-xs text-muted-foreground">You’ll use this number to sign in.</p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
          className="h-11 bg-card"
        />
        <p className="text-xs text-muted-foreground">At least {PASSWORD_MIN_LENGTH} characters.</p>
      </div>

      <Separator />

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-1 text-sm font-semibold">Your event</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="event_type">Type</Label>
            <select id="event_type" name="event_type" defaultValue="WEDDING" className={selectClass}>
              {Object.entries(EVENT_TYPES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="event_date">Date</Label>
            <Input id="event_date" name="event_date" type="date" required className="h-11 bg-card" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="event_name">Event name</Label>
          <Input
            id="event_name"
            name="event_name"
            placeholder="e.g. Neema & Baraka"
            required
            className="h-11 bg-card"
          />
        </div>
      </fieldset>

      {state.error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="h-11">
        {pending ? "Creating your event…" : "Create account and event"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
