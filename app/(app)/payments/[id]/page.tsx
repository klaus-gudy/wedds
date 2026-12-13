import { io } from "next/cache";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, MessageCircle, MessageSquareText, Plus } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getContributor, getEvent, getPayment } from "@/lib/data";
import { eventTitleSw } from "@/lib/events";
import { can } from "@/lib/roles";
import { CARD_TYPES, PAYMENT_METHODS, formatAmount, formatDate } from "@/lib/format";
import { smsLink, thankYouMessage, whatsappLink } from "@/lib/messages";

function receiptNumber(receiptNo: number) {
  return `RCPT-${String(receiptNo).padStart(4, "0")}`;
}

async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await io();
  const payment = await getPayment(id);
  if (!payment) notFound();
  const [contributor, event] = await Promise.all([getContributor(payment.contributor_id), getEvent()]);

  // Pledge and totals are the contributor's figures as of today, which can
  // include payments made after this one.
  const pledged = contributor?.pledged ?? 0;
  const paidTotal = contributor?.paid ?? payment.amount;
  const message = thankYouMessage({
    name: payment.contributor_name,
    amount: payment.amount,
    method: payment.method,
    pledged,
    paidTotal,
    event,
  });

  const rows: [string, string][] = [
    ["Received from", payment.contributor_name],
    ["Amount", `TZS ${formatAmount(payment.amount)}`],
    ["Method", PAYMENT_METHODS[payment.method]],
    ...(payment.reference ? ([["Reference", payment.reference]] as [string, string][]) : []),
    ["Date", formatDate(payment.paid_on)],
    ["Received by", payment.received_by_name ?? "—"],
    ...(pledged
      ? ([
          ["Pledge", `TZS ${formatAmount(pledged)}`],
          ["Paid in total", `TZS ${formatAmount(paidTotal)}`],
          ["Balance", pledged > paidTotal ? `TZS ${formatAmount(pledged - paidTotal)}` : "Paid in full"],
        ] as [string, string][])
      : []),
    ...(contributor?.card_type
      ? ([["Card", `${CARD_TYPES[contributor.card_type]}${contributor.card_issued ? " · issued" : pledged <= paidTotal ? " · ready to issue" : ""}`]] as [string, string][])
      : []),
  ];

  return (
    <div className="flex flex-wrap items-start gap-6">
      <Card className="min-w-0 flex-[999_1_420px] print:ring-0">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[oklch(0.45_0.0887_163.87)] print:hidden">
                <CheckCircle2 className="size-5" aria-hidden />
                <span className="text-sm font-medium">Payment saved</span>
              </div>
              <h1 className="mt-2 font-serif text-4xl">Receipt</h1>
              <p className="text-sm text-muted-foreground">
                {eventTitleSw(event)} · {formatDate(event.event_date)}
              </p>
            </div>
            <span className="font-mono text-sm text-muted-foreground">{receiptNumber(payment.receipt_no)}</span>
          </div>
        </CardHeader>
        <CardContent>
          <Separator className="mb-2" />
          <dl className="divide-y text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          {payment.note ? <p className="mt-3 text-sm text-muted-foreground">Note: {payment.note}</p> : null}
        </CardContent>
      </Card>

      <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 print:hidden">
        <Card>
          <CardHeader>
            <CardTitle className="font-semibold">Say thank you</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="rounded-2xl rounded-bl-sm bg-accent px-3.5 py-3 text-sm leading-relaxed">{message}</p>
            {payment.contributor_phone ? (
              <div className="grid grid-cols-2 gap-2">
                <Button asChild className="h-11">
                  <a href={whatsappLink(payment.contributor_phone, message)} target="_blank" rel="noreferrer">
                    <MessageCircle aria-hidden />
                    WhatsApp
                  </a>
                </Button>
                <Button asChild variant="outline" className="h-11">
                  <a href={smsLink(payment.contributor_phone, message)}>
                    <MessageSquareText aria-hidden />
                    SMS
                  </a>
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No phone number saved for this person.</p>
            )}
          </CardContent>
        </Card>
        <div className="grid grid-cols-2 gap-2">
          <PrintButton />
          {can(event.role, "money:record") ? (
            <Button asChild variant="outline" className="h-11">
              <Link href="/payments/new">
                <Plus aria-hidden />
                Another
              </Link>
            </Button>
          ) : null}
        </div>
      </aside>
    </div>
  );
}

export default function PaymentReceiptPage({ params }: PageProps<"/payments/[id]">) {
  return (
    <Suspense fallback={<div className="h-[520px] animate-pulse rounded-xl bg-muted" />}>
      <Receipt params={params} />
    </Suspense>
  );
}
