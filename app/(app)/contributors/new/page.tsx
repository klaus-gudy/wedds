import { io } from "next/cache";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { getCommittee, getEvent } from "@/lib/data";
import { usesSides } from "@/lib/events";
import { can } from "@/lib/roles";
import { ContributorForm } from "./contributor-form";

async function LoadedForm({ searchParams }: { searchParams: Promise<{ then?: string }> }) {
  const { then } = await searchParams;
  await io();
  const [committee, event] = await Promise.all([getCommittee(), getEvent()]);
  return (
    <ContributorForm
      committee={committee}
      showSides={usesSides(event.type)}
      canRecord={can(event.role, "money:record")}
      thenPay={then === "pay"}
    />
  );
}

export default function NewContributorPage({ searchParams }: PageProps<"/contributors/new">) {
  return (
    <>
      <Link
        href="/contributors"
        className="-mb-2 inline-flex w-fit items-center gap-1 text-sm text-primary hover:underline"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Back to contributors
      </Link>
      <PageHeader title="Add a contributor" description="Record who they are and what they pledged." />
      <Suspense fallback={<div className="h-[560px] max-w-2xl animate-pulse rounded-xl bg-muted" />}>
        <LoadedForm searchParams={searchParams as Promise<{ then?: string }>} />
      </Suspense>
    </>
  );
}
