import { db } from "@/lib/db";
import type { CardType, PaymentMethod, Side } from "@/lib/format";
import { todayIso } from "@/lib/format";

export type Wedding = {
  couple: string;
  wedding_date: string;
  venue: string;
  target: number;
  payment_instructions: string;
};

export type CommitteeMember = {
  id: number;
  name: string;
  phone: string;
  role: "admin" | "treasurer" | "member";
};

export type Status = "paid" | "partial" | "unpaid";

export type ContributorRow = {
  id: number;
  name: string;
  phone: string;
  side: Side;
  relation: string;
  owner_id: number | null;
  owner_name: string | null;
  card_type: CardType | null;
  card_issued: number;
  pledged: number;
  paid: number;
  balance: number;
  last_paid_on: string | null;
  status: Status;
};

export type PaymentRow = {
  id: number;
  contributor_id: number;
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

// node:sqlite returns null-prototype rows; copy them into plain objects so
// they can be passed to Client Components.
function plain<T>(rows: unknown[]): T[] {
  return rows.map((row) => ({ ...(row as object) }) as T);
}

export function getWedding(): Wedding {
  const row = db()
    .prepare("SELECT couple, wedding_date, venue, target, payment_instructions FROM wedding WHERE id = 1")
    .get();
  return { ...(row as Wedding) };
}

export function getCommittee(): CommitteeMember[] {
  return plain<CommitteeMember>(
    db().prepare("SELECT id, name, phone, role FROM committee_members ORDER BY id").all(),
  );
}

function statusOf(pledged: number, paid: number): Status {
  if (paid > 0 && paid >= pledged) return "paid";
  if (paid > 0) return "partial";
  return "unpaid";
}

export function getContributors(): ContributorRow[] {
  const rows = plain<Omit<ContributorRow, "balance" | "status">>(
    db()
      .prepare(
        `SELECT c.id, c.name, c.phone, c.side, c.relation, c.owner_id, m.name AS owner_name,
                c.card_type, c.card_issued,
                COALESCE((SELECT SUM(amount) FROM pledges p WHERE p.contributor_id = c.id), 0) AS pledged,
                COALESCE((SELECT SUM(amount) FROM payments y WHERE y.contributor_id = c.id), 0) AS paid,
                (SELECT MAX(paid_on) FROM payments y WHERE y.contributor_id = c.id) AS last_paid_on
           FROM contributors c
           LEFT JOIN committee_members m ON m.id = c.owner_id
          ORDER BY c.name COLLATE NOCASE`,
      )
      .all(),
  );
  return rows.map((row) => ({
    ...row,
    balance: Math.max(0, row.pledged - row.paid),
    status: statusOf(row.pledged, row.paid),
  }));
}

export function getContributor(id: number): ContributorRow | undefined {
  return getContributors().find((c) => c.id === id);
}

export function getSummary() {
  const contributors = getContributors();
  const wedding = getWedding();
  const sum = (pick: (c: ContributorRow) => number) =>
    contributors.reduce((total, c) => total + pick(c), 0);

  const weekAgo = new Date(`${todayIso()}T00:00:00Z`);
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 6);
  const thisWeek = db()
    .prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE paid_on >= ?")
    .get(weekAgo.toISOString().slice(0, 10)) as { total: number };

  const count = (status: Status) => contributors.filter((c) => c.status === status).length;
  return {
    wedding,
    target: wedding.target,
    pledged: sum((c) => c.pledged),
    collected: sum((c) => c.paid),
    outstanding: sum((c) => c.balance),
    collectedThisWeek: thisWeek.total,
    people: contributors.length,
    withBalance: contributors.filter((c) => c.balance > 0).length,
    counts: { paid: count("paid"), partial: count("partial"), unpaid: count("unpaid") },
  };
}

/** Totals per 7-day window, oldest first, ending today. */
export function getWeeklyCollections(weeks = 8) {
  const end = new Date(`${todayIso()}T00:00:00Z`);
  const result: { start: string; total: number }[] = [];
  const query = db().prepare(
    "SELECT COALESCE(SUM(amount), 0) AS total FROM payments WHERE paid_on BETWEEN ? AND ?",
  );
  for (let i = weeks - 1; i >= 0; i--) {
    const to = new Date(end);
    to.setUTCDate(end.getUTCDate() - i * 7);
    const from = new Date(to);
    from.setUTCDate(to.getUTCDate() - 6);
    const start = from.toISOString().slice(0, 10);
    const { total } = query.get(start, to.toISOString().slice(0, 10)) as { total: number };
    result.push({ start, total });
  }
  return result;
}

const PAYMENT_SELECT = `
  SELECT y.id, y.contributor_id, c.name AS contributor_name, c.phone AS contributor_phone,
         y.amount, y.method, y.reference, m.name AS received_by_name, y.paid_on, y.note, y.created_at
    FROM payments y
    JOIN contributors c ON c.id = y.contributor_id
    LEFT JOIN committee_members m ON m.id = y.received_by`;

export function getPayments(limit = 500): PaymentRow[] {
  return plain<PaymentRow>(
    db().prepare(`${PAYMENT_SELECT} ORDER BY y.paid_on DESC, y.id DESC LIMIT ?`).all(limit),
  );
}

export function getPayment(id: number): PaymentRow | undefined {
  const row = db().prepare(`${PAYMENT_SELECT} WHERE y.id = ?`).get(id);
  return row ? { ...(row as PaymentRow) } : undefined;
}
