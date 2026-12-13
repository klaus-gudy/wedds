import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Status } from "@/lib/data";

export const STATUS_LABELS: Record<Status, string> = {
  paid: "Paid",
  partial: "Partial",
  unpaid: "Not paid",
};

const STYLES: Record<Status, string> = {
  paid: "bg-chart-4/12 text-[oklch(0.45_0.0887_163.87)]",
  partial: "bg-chart-5/15 text-[oklch(0.5_0.1_70)]",
  unpaid: "bg-destructive/10 text-destructive",
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <Badge variant="secondary" className={cn(STYLES[status], className)}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}

/** A thin paid-vs-pledged bar coloured by status. */
export function PaidBar({ status, paid, pledged }: { status: Status; paid: number; pledged: number }) {
  const pct = pledged > 0 ? Math.min(100, Math.round((paid / pledged) * 100)) : paid > 0 ? 100 : 0;
  const color =
    status === "paid" ? "bg-chart-4" : status === "partial" ? "bg-chart-5" : "bg-destructive";
  return (
    <div aria-hidden className="h-1 w-full max-w-28 rounded-full bg-muted">
      <div className={cn("h-1 rounded-full", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}
