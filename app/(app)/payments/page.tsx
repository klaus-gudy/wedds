import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getPayments } from "@/lib/data";
import { PAYMENT_METHODS, formatAmount, formatDate } from "@/lib/format";

async function PaymentList() {
  await io();
  const payments = await getPayments();
  const total = payments.reduce((sum, p) => sum + p.amount, 0);

  if (payments.length === 0) {
    return (
      <Card className="items-center px-6 py-12 text-center">
        <p className="text-muted-foreground">No payments recorded yet.</p>
        <Button asChild>
          <Link href="/payments/new">Record the first payment</Link>
        </Button>
      </Card>
    );
  }

  return (
    <Card className="gap-0 py-0">
      <Table className="min-w-[760px]">
        <TableHeader className="bg-sidebar">
          <TableRow>
            <TableHead className="w-[14%] pl-4">Date</TableHead>
            <TableHead className="w-[26%]">From</TableHead>
            <TableHead className="w-[16%]">Method</TableHead>
            <TableHead className="w-[16%]">Reference</TableHead>
            <TableHead className="w-[14%]">Received by</TableHead>
            <TableHead className="w-[14%] pr-4 text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {payments.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="pl-4 text-muted-foreground">{formatDate(p.paid_on)}</TableCell>
              <TableCell>
                <Link href={`/payments/${p.id}`} className="font-medium hover:underline">
                  {p.contributor_name}
                </Link>
              </TableCell>
              <TableCell>{PAYMENT_METHODS[p.method]}</TableCell>
              <TableCell className="font-mono text-xs">{p.reference || "—"}</TableCell>
              <TableCell>{p.received_by_name ?? "—"}</TableCell>
              <TableCell className="pr-4 text-right font-semibold tabular-nums">{formatAmount(p.amount)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell className="pl-4 font-semibold" colSpan={5}>
              Total from {payments.length} payments
            </TableCell>
            <TableCell className="pr-4 text-right font-semibold tabular-nums">{formatAmount(total)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </Card>
  );
}

export default function PaymentsPage() {
  return (
    <>
      <PageHeader title="Payments" description="Every shilling received, newest first. Amounts in TZS.">
        <Button asChild size="lg">
          <Link href="/payments/new">
            <Plus aria-hidden />
            Record payment
          </Link>
        </Button>
      </PageHeader>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <PaymentList />
      </Suspense>
    </>
  );
}
