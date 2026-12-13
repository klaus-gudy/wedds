import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Check, Pencil, Plus } from "lucide-react";
import { switchEvent } from "@/app/(app)/events/actions";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCurrentEvent, getMyEvents, requireUser } from "@/lib/auth";
import { EVENT_TYPES } from "@/lib/events";
import { formatDate } from "@/lib/format";
import { ROLE_LABELS, can } from "@/lib/roles";

export const metadata: Metadata = { title: "Your events · Wedds" };

async function EventList() {
  const user = await requireUser();
  const [events, current] = await Promise.all([getMyEvents(user.id), getCurrentEvent(user.id)]);

  if (events.length === 0) {
    return (
      <Card className="items-center px-6 py-12 text-center">
        <p className="text-muted-foreground">You’re not on any event’s committee yet.</p>
        <Button asChild>
          <Link href="/events/new">Create an event</Link>
        </Button>
      </Card>
    );
  }

  return (
    <ul className="flex max-w-2xl flex-col gap-3">
      {events.map((event) => {
        const isCurrent = event.id === current?.id;
        return (
          <li key={event.id}>
            <Card size="sm" className="flex-row items-center gap-4 px-4">
              <div className="min-w-0 flex-1">
                <div className="text-xs text-muted-foreground">
                  {EVENT_TYPES[event.type]} · {ROLE_LABELS[event.role]}
                </div>
                <div className="font-semibold">{event.name}</div>
                <div className="text-xs text-muted-foreground">
                  {formatDate(event.eventDate.toISOString())}
                  {event.venue ? ` · ${event.venue}` : ""}
                </div>
              </div>
              {isCurrent ? (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                    <Check className="size-4" aria-hidden />
                    Current
                  </span>
                  {can(event.role, "event:edit") ? (
                    <Button asChild variant="outline" size="sm">
                      <Link href="/events/edit">
                        <Pencil aria-hidden />
                        Edit
                      </Link>
                    </Button>
                  ) : null}
                </div>
              ) : (
                <form action={switchEvent}>
                  <input type="hidden" name="event_id" value={event.id} />
                  <Button type="submit" variant="outline" size="sm">
                    Open
                  </Button>
                </form>
              )}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

export default function EventsPage() {
  return (
    <>
      <PageHeader title="Your events" description="Each event has its own committee, contributors and payments.">
        <Button asChild size="lg">
          <Link href="/events/new">
            <Plus aria-hidden />
            New event
          </Link>
        </Button>
      </PageHeader>
      <Suspense fallback={<div className="h-48 max-w-2xl animate-pulse rounded-xl bg-muted" />}>
        <EventList />
      </Suspense>
    </>
  );
}
