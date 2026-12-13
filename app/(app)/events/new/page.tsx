import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { EventForm } from "../event-form";

export const metadata: Metadata = { title: "New event · Wedds" };

export default function NewEventPage() {
  return (
    <>
      <PageHeader
        title="New event"
        description="Another wedding, send-off or gathering. You’ll be its owner, with its own contributors and payments."
      />
      <EventForm mode="create" />
    </>
  );
}
