import { cache } from "react";
import type { EventRole, EventType } from "@/generated/prisma/enums";
import { requireEvent } from "@/lib/auth";
import type { CardType, PaymentMethod, Side } from "@/lib/format";
import { todayIso } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

// Every getter here resolves the signed-in user's current event itself and
// filters by it, so no caller can ask for another event's data.

export type EventInfo = {
  id: string;
  type: EventType;
  name: string;
  event_date: string;
  venue: string;
  target: number;
  payment_instructions: string;
  /** The signed-in user's role on this event's committee. */
  role: EventRole;
};

export type CommitteeMember = {
  id: string;
  name: string;
  phone: string;
  role: EventRole;
};

export type Status = "paid" | "partial" | "unpaid";

export type ContributorRow = {
  id: string;
  name: string;
  /** Local form, "0754 210 118", or "" when unknown. */
  phone: string;
  side: Side | null;
  relation: string;
  owner_id: string | null;
  owner_name: string | null;
  card_type: CardType | null;
  card_issued: boolean;
  pledged: number;
  paid: number;
  balance: number;
  last_paid_on: string | null;
  status: Status;
};

export type PaymentRow = {
  id: string;
  receipt_no: number;
  contributor_id: string;
  contributor_name: string;
  contributor_phone: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  received_by_name: string | null;
  paid_on: string;
  note: string;
  created_at: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

/** A @db.Date value as "YYYY-MM-DD". */
function day(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function dateOnly(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function statusOf(pledged: number, paid: number): Status {
  if (paid > 0 && paid >= pledged) return "paid";
  if (paid > 0) return "partial";
  return "unpaid";
}

export const getEvent = cache(async (): Promise<EventInfo> => {
  const { eventId, role } = await requireEvent();
  const event = await prisma.event.findUniqueOrThrow({
    where: { id: eventId },
    select: {
      id: true,
      type: true,
      name: true,
      eventDate: true,
      venue: true,
      target: true,
      paymentInstructions: true,
    },
  });
  return {
    id: event.id,
    type: event.type,
    name: event.name,
    event_date: day(event.eventDate),
    venue: event.venue,
    target: event.target,
    payment_instructions: event.paymentInstructions,
    role,
  };
});

export const getCommittee = cache(async (): Promise<CommitteeMember[]> => {
  const { eventId } = await requireEvent();
  const members = await prisma.eventMember.findMany({
    where: { eventId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true, phoneNumber: true, role: true },
  });
  return members.map((m) => ({
    id: m.id,
    name: m.name,
    phone: m.phoneNumber ? formatPhone(m.phoneNumber) : "",
    role: m.role,
  }));
});

export const getContributors = cache(async (): Promise<ContributorRow[]> => {
  const { eventId } = await requireEvent();
  const [contributors, pledges, payments] = await Promise.all([
    prisma.contributor.findMany({
      where: { eventId },
      select: {
        id: true,
        name: true,
        phoneNumber: true,
        side: true,
        relation: true,
        ownerId: true,
        owner: { select: { name: true } },
        cardType: true,
        cardIssuedAt: true,
      },
    }),
    prisma.pledge.groupBy({ by: ["contributorId"], where: { eventId }, _sum: { amount: true } }),
    prisma.payment.groupBy({
      by: ["contributorId"],
      where: { eventId },
      _sum: { amount: true },
      _max: { paidOn: true },
    }),
  ]);

  const pledgedBy = new Map(pledges.map((p) => [p.contributorId, p._sum.amount ?? 0]));
  const paidBy = new Map(payments.map((p) => [p.contributorId, p]));

  return contributors
    .map((c) => {
      const pledged = pledgedBy.get(c.id) ?? 0;
      const pay = paidBy.get(c.id);
      const paid = pay?._sum.amount ?? 0;
      return {
        id: c.id,
        name: c.name,
        phone: c.phoneNumber ? formatPhone(c.phoneNumber) : "",
        side: c.side ? (c.side.toLowerCase() as Side) : null,
        relation: c.relation,
        owner_id: c.ownerId,
        owner_name: c.owner?.name ?? null,
        card_type: c.cardType ? (c.cardType.toLowerCase() as CardType) : null,
        card_issued: c.cardIssuedAt !== null,
        pledged,
        paid,
        balance: Math.max(0, pledged - paid),
        last_paid_on: pay?._max.paidOn ? day(pay._max.paidOn) : null,
        status: statusOf(pledged, paid),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
});

export async function getContributor(id: string): Promise<ContributorRow | undefined> {
  return (await getContributors()).find((c) => c.id === id);
}

export async function getSummary() {
  const { eventId } = await requireEvent();
  const [contributors, event] = await Promise.all([getContributors(), getEvent()]);
  const sum = (pick: (c: ContributorRow) => number) =>
    contributors.reduce((total, c) => total + pick(c), 0);

  const weekAgo = dateOnly(todayIso());
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 6);
  const thisWeek = await prisma.payment.aggregate({
    where: { eventId, paidOn: { gte: weekAgo } },
    _sum: { amount: true },
  });

  const count = (status: Status) => contributors.filter((c) => c.status === status).length;
  return {
    event,
    target: event.target,
    pledged: sum((c) => c.pledged),
    collected: sum((c) => c.paid),
    outstanding: sum((c) => c.balance),
    collectedThisWeek: thisWeek._sum.amount ?? 0,
    people: contributors.length,
    withBalance: contributors.filter((c) => c.balance > 0).length,
    counts: { paid: count("paid"), partial: count("partial"), unpaid: count("unpaid") },
  };
}

/** Totals per 7-day window, oldest first, ending today. */
export async function getWeeklyCollections(weeks = 8) {
  const { eventId } = await requireEvent();
  const end = dateOnly(todayIso());
  const first = new Date(end);
  first.setUTCDate(end.getUTCDate() - weeks * 7 + 1);

  const payments = await prisma.payment.findMany({
    where: { eventId, paidOn: { gte: first, lte: end } },
    select: { amount: true, paidOn: true },
  });

  const result = Array.from({ length: weeks }, (_, i) => {
    const start = new Date(first);
    start.setUTCDate(first.getUTCDate() + i * 7);
    return { start: day(start), total: 0 };
  });
  for (const p of payments) {
    const index = Math.floor((p.paidOn.getTime() - first.getTime()) / (7 * 86_400_000));
    if (result[index]) result[index].total += p.amount;
  }
  return result;
}

const PAYMENT_SELECT = {
  id: true,
  receiptNo: true,
  contributorId: true,
  contributor: { select: { name: true, phoneNumber: true } },
  amount: true,
  method: true,
  reference: true,
  receivedBy: { select: { name: true } },
  paidOn: true,
  note: true,
  createdAt: true,
} as const;

type PaymentRecord = {
  id: string;
  receiptNo: number;
  contributorId: string;
  contributor: { name: string; phoneNumber: string | null };
  amount: number;
  method: string;
  reference: string;
  receivedBy: { name: string } | null;
  paidOn: Date;
  note: string;
  createdAt: Date;
};

function toPaymentRow(p: PaymentRecord): PaymentRow {
  return {
    id: p.id,
    receipt_no: p.receiptNo,
    contributor_id: p.contributorId,
    contributor_name: p.contributor.name,
    contributor_phone: p.contributor.phoneNumber ? formatPhone(p.contributor.phoneNumber) : "",
    amount: p.amount,
    method: p.method.toLowerCase() as PaymentMethod,
    reference: p.reference,
    received_by_name: p.receivedBy?.name ?? null,
    paid_on: day(p.paidOn),
    note: p.note,
    created_at: p.createdAt.toISOString(),
  };
}

export async function getPayments(limit = 500): Promise<PaymentRow[]> {
  const { eventId } = await requireEvent();
  const payments = await prisma.payment.findMany({
    where: { eventId },
    orderBy: [{ paidOn: "desc" }, { receiptNo: "desc" }],
    take: limit,
    select: PAYMENT_SELECT,
  });
  return payments.map(toPaymentRow);
}

export async function getPayment(id: string): Promise<PaymentRow | undefined> {
  if (!isUuid(id)) return undefined;
  const { eventId } = await requireEvent();
  const payment = await prisma.payment.findFirst({ where: { id, eventId }, select: PAYMENT_SELECT });
  return payment ? toPaymentRow(payment) : undefined;
}
