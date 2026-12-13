import { io } from "next/cache";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { getCommittee, getContributors, getWedding } from "@/lib/data";
import { todayIso } from "@/lib/format";
import { PaymentForm } from "./payment-form";

async function LoadedForm({ searchParams }: { searchParams: Promise<{ contributor?: string }> }) {
  const { contributor } = await searchParams;
  await io();
  const contributors = getContributors().map(({ id, name, phone, pledged, paid, balance, card_type }) => ({
    id,
    name,
    phone,
    pledged,
    paid,
    balance,
    card_type,
  }));
  const requested = Number(contributor);
  const initial = contributors.some((c) => c.id === requested) ? requested : null;
  return (
    <PaymentForm
      // Remount when the preselected person changes so the form resets.
      key={initial ?? "none"}
      contributors={contributors}
      committee={getCommittee()}
      wedding={getWedding()}
      initialContributorId={initial}
      today={todayIso()}
    />
  );
}

export default function NewPaymentPage({ searchParams }: PageProps<"/payments/new">) {
  return (
    <>
      <Link href="/" className="-mb-2 inline-flex w-fit items-center gap-1 text-sm text-primary hover:underline">
        <ChevronLeft className="size-4" aria-hidden />
        Back to dashboard
      </Link>
      <PageHeader title="Record a payment" />
      <Suspense fallback={<div className="h-[560px] animate-pulse rounded-xl bg-muted" />}>
        <LoadedForm searchParams={searchParams as Promise<{ contributor?: string }>} />
      </Suspense>
    </>
  );
}
