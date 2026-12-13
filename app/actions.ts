"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { CARD_TYPES, PAYMENT_METHODS, SIDES, parseAmount } from "@/lib/format";

export type FormState = { error?: string };

// Every action checks the session itself: Server Actions can be called with
// a direct POST, so the proxy redirect alone does not protect them.

function text(formData: FormData, key: string, max = 200): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

function optionalId(formData: FormData, key: string): number | null {
  const value = Number(formData.get(key));
  return Number.isInteger(value) && value > 0 ? value : null;
}

function committeeMemberExists(id: number | null): boolean {
  if (id === null) return true;
  return Boolean(db().prepare("SELECT 1 FROM committee_members WHERE id = ?").get(id));
}

export async function createContributor(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const name = text(formData, "name", 120);
  const phone = text(formData, "phone", 30);
  const side = text(formData, "side");
  const relation = text(formData, "relation", 60);
  const ownerId = optionalId(formData, "owner_id");
  const cardType = text(formData, "card_type");
  const note = text(formData, "note", 500);
  const pledgeRaw = text(formData, "pledge");
  const pledge = pledgeRaw === "" ? 0 : parseAmount(pledgeRaw);

  if (!name) return { error: "Enter the contributor’s name." };
  if (!(side in SIDES)) return { error: "Choose the bride’s or the groom’s side." };
  if (cardType && !(cardType in CARD_TYPES)) return { error: "Choose a valid card type." };
  if (Number.isNaN(pledge) || pledge < 0) return { error: "Enter the pledge as a whole number of shillings." };
  if (!committeeMemberExists(ownerId)) return { error: "Choose a committee member from the list." };

  const database = db();
  database.exec("BEGIN");
  let id: number | bigint;
  try {
    id = database
      .prepare(
        "INSERT INTO contributors (name, phone, side, relation, owner_id, card_type, note) VALUES (?, ?, ?, ?, ?, ?, ?)",
      )
      .run(name, phone, side, relation, ownerId, cardType || null, note).lastInsertRowid;
    if (pledge > 0) {
      database.prepare("INSERT INTO pledges (contributor_id, amount) VALUES (?, ?)").run(id, pledge);
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }

  revalidatePath("/", "layout");
  redirect(formData.get("then") === "pay" ? `/payments/new?contributor=${id}` : "/contributors");
}

export async function recordPayment(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireUser();
  const contributorId = optionalId(formData, "contributor_id");
  const amount = parseAmount(formData.get("amount"));
  const method = text(formData, "method");
  const reference = text(formData, "reference", 60);
  const receivedBy = optionalId(formData, "received_by");
  const paidOn = text(formData, "paid_on", 10);
  const note = text(formData, "note", 500);

  if (
    contributorId === null ||
    !db().prepare("SELECT 1 FROM contributors WHERE id = ?").get(contributorId)
  ) {
    return { error: "Choose who the payment is from." };
  }
  if (!Number.isInteger(amount) || amount <= 0) return { error: "Enter an amount above zero." };
  if (!(method in PAYMENT_METHODS)) return { error: "Choose how the money was paid." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn) || Number.isNaN(Date.parse(paidOn))) {
    return { error: "Enter the date the money was received." };
  }
  if (!committeeMemberExists(receivedBy)) return { error: "Choose a committee member from the list." };

  const { lastInsertRowid } = db()
    .prepare(
      "INSERT INTO payments (contributor_id, amount, method, reference, received_by, paid_on, note) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .run(contributorId, amount, method, reference, receivedBy, paidOn, note);

  revalidatePath("/", "layout");
  redirect(`/payments/${lastInsertRowid}`);
}

export async function setCardIssued(formData: FormData): Promise<void> {
  await requireUser();
  const id = optionalId(formData, "contributor_id");
  if (id === null) return;
  const issued = formData.get("issued") === "1" ? 1 : 0;
  db().prepare("UPDATE contributors SET card_issued = ? WHERE id = ?").run(issued, id);
  revalidatePath("/", "layout");
}
