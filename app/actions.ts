"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { CardType, PaymentMethod, Side } from "@/generated/prisma/enums";
import { requireEvent } from "@/lib/auth";
import { isUuid } from "@/lib/data";
import { usesSides } from "@/lib/events";
import { CARD_TYPES, PAYMENT_METHODS, SIDES, parseAmount } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { NOT_ALLOWED, can } from "@/lib/roles";

export type FormState = { error?: string };

// Every action checks the session and the user's role itself: Server Actions
// can be called with a direct POST, so hidden buttons protect nothing. Each
// query is also filtered by the current event, so an id from another event
// matches nothing.

function text(formData: FormData, key: string, max = 200): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

function optionalId(formData: FormData, key: string): string | null {
  const value = formData.get(key);
  return isUuid(value) ? value : null;
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

/** A committee member of this event, or null for "nobody". */
async function memberOfEvent(id: string | null, eventId: string): Promise<boolean> {
  if (id === null) return true;
  return (await prisma.eventMember.count({ where: { id, eventId } })) === 1;
}

export async function createContributor(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const scope = await requireEvent();
  if (!can(scope.role, "contributor:add")) return { error: NOT_ALLOWED };

  const name = text(formData, "name", 120);
  const phoneRaw = text(formData, "phone", 30);
  const phoneNumber = phoneRaw ? normalizePhone(phoneRaw) : null;
  const side = text(formData, "side");
  const relation = text(formData, "relation", 60);
  const ownerId = optionalId(formData, "owner_id");
  const cardType = text(formData, "card_type");
  const note = text(formData, "note", 500);
  const pledgeRaw = text(formData, "pledge");
  const pledge = pledgeRaw === "" ? 0 : parseAmount(pledgeRaw);

  const event = await prisma.event.findUniqueOrThrow({
    where: { id: scope.eventId },
    select: { type: true },
  });

  if (!name) return { error: "Enter the contributor’s name." };
  if (phoneRaw && !phoneNumber) return { error: "Enter a valid phone number, like 0754 123 456, or leave it empty." };
  if (usesSides(event.type) && !(side in SIDES)) return { error: "Choose the bride’s or the groom’s side." };
  if (cardType && !(cardType in CARD_TYPES)) return { error: "Choose a valid card type." };
  if (!Number.isSafeInteger(pledge) || pledge < 0 || pledge > 2_000_000_000) {
    return { error: "Enter the pledge as a whole number of shillings." };
  }
  if (!(await memberOfEvent(ownerId, scope.eventId))) return { error: "Choose a committee member from the list." };

  const contributor = await prisma.contributor.create({
    data: {
      tenantId: scope.tenantId,
      eventId: scope.eventId,
      name,
      phoneNumber,
      side: usesSides(event.type) ? (side.toUpperCase() as Side) : null,
      relation,
      ownerId,
      cardType: cardType ? (cardType.toUpperCase() as CardType) : null,
      note,
      // tenantId and eventId come from the contributor through the relation.
      pledges: pledge > 0 ? { create: { amount: pledge } } : undefined,
    },
    select: { id: true },
  });

  revalidatePath("/", "layout");
  redirect(formData.get("then") === "pay" ? `/payments/new?contributor=${contributor.id}` : "/contributors");
}

export async function recordPayment(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const scope = await requireEvent();
  if (!can(scope.role, "money:record")) return { error: NOT_ALLOWED };

  const contributorId = optionalId(formData, "contributor_id");
  const amount = parseAmount(formData.get("amount"));
  const method = text(formData, "method");
  const reference = text(formData, "reference", 60);
  const receivedBy = optionalId(formData, "received_by");
  const paidOn = text(formData, "paid_on", 10);
  const note = text(formData, "note", 500);

  if (
    contributorId === null ||
    (await prisma.contributor.count({ where: { id: contributorId, eventId: scope.eventId } })) !== 1
  ) {
    return { error: "Choose who the payment is from." };
  }
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 2_000_000_000) {
    return { error: "Enter an amount above zero." };
  }
  if (!(method in PAYMENT_METHODS)) return { error: "Choose how the money was paid." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn) || Number.isNaN(Date.parse(paidOn))) {
    return { error: "Enter the date the money was received." };
  }
  if (!(await memberOfEvent(receivedBy, scope.eventId))) return { error: "Choose a committee member from the list." };

  let paymentId: string;
  try {
    paymentId = await prisma.$transaction(async (tx) => {
      // Locks the event row, so two payments saved at once get different numbers.
      const { nextReceiptNo } = await tx.event.update({
        where: { id: scope.eventId },
        data: { nextReceiptNo: { increment: 1 } },
        select: { nextReceiptNo: true },
      });
      const payment = await tx.payment.create({
        data: {
          tenantId: scope.tenantId,
          eventId: scope.eventId,
          contributorId,
          receiptNo: nextReceiptNo - 1,
          amount,
          method: method.toUpperCase() as PaymentMethod,
          reference,
          receivedById: receivedBy,
          paidOn: new Date(`${paidOn}T00:00:00Z`),
          note,
        },
        select: { id: true },
      });
      return payment.id;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "A payment with this reference is already recorded for this event." };
    }
    throw error;
  }

  revalidatePath("/", "layout");
  redirect(`/payments/${paymentId}`);
}

export async function setCardIssued(formData: FormData): Promise<void> {
  const scope = await requireEvent();
  if (!can(scope.role, "card:issue")) return;
  const id = optionalId(formData, "contributor_id");
  if (id === null) return;
  const issued = formData.get("issued") === "1";
  await prisma.contributor.updateMany({
    where: { id, eventId: scope.eventId },
    data: { cardIssuedAt: issued ? new Date() : null },
  });
  revalidatePath("/", "layout");
}
