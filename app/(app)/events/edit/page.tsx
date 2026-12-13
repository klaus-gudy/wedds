import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { getEvent } from "@/lib/data";
import { NOT_ALLOWED, can } from "@/lib/roles";
import { EventForm } from "../event-form";

export const metadata: Metadata = { title: "Event details · Wedds" };

async function LoadedForm() {
  const event = await getEvent();
  if (!can(event.role, "event:edit")) {
    return <Card className="max-w-2xl px-6 py-8 text-muted-foreground">{NOT_ALLOWED}</Card>;
  }
  return <EventForm mode="update" defaults={event} />;
}

export default function EditEventPage() {
  return (
    <>
      <PageHeader title="Event details" description="The date, target and payment details shown on the dashboard and in messages." />
      <Suspense fallback={<div className="h-[480px] max-w-2xl animate-pulse rounded-xl bg-muted" />}>
        <LoadedForm />
      </Suspense>
    </>
  );
}
