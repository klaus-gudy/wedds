"use server";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { EventType } from "@/generated/prisma/enums";
import { CURRENT_EVENT_COOKIE, getMyEvents, requireEvent, requireUser } from "@/lib/auth";
import { isEventType } from "@/lib/events";
import { parseAmount } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { NOT_ALLOWED, can } from "@/lib/roles";

export type EventFormState = { error?: string };

type EventFields = {
  type: EventType;
  name: string;
  eventDate: Date;
  venue: string;
  target: number;
  paymentInstructions: string;
};

function text(formData: FormData, key: string, max = 200): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

function readEventFields(formData: FormData): EventFields | { error: string } {
  const type = text(formData, "type");
  const name = text(formData, "name", 120);
  const date = text(formData, "event_date", 10);
  const targetRaw = text(formData, "target");
  const target = targetRaw === "" ? 0 : parseAmount(targetRaw);

  if (!isEventType(type)) return { error: "Choose what kind of event it is." };
  if (!name) return { error: "Give the event a name, like “Neema & Baraka”." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    return { error: "Enter the date of the event." };
  }
  if (!Number.isSafeInteger(target) || target < 0 || target > 2_000_000_000) {
    return { error: "Enter the target as a whole number of shillings." };
  }
  return {
    type,
    name,
    eventDate: new Date(`${date}T00:00:00Z`),
    venue: text(formData, "venue", 120),
    target,
    paymentInstructions: text(formData, "payment_instructions", 200),
  };
}

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

/** Makes another of the user's events the current one. */
export async function switchEvent(formData: FormData): Promise<void> {
  const user = await requireUser();
  const eventId = String(formData.get("event_id") ?? "");
  const events = await getMyEvents(user.id);
  if (events.some((event) => event.id === eventId)) {
    (await cookies()).set(CURRENT_EVENT_COOKIE, eventId, COOKIE_OPTIONS);
  }
  revalidatePath("/", "layout");
  redirect("/");
}

/** A new event in the user's own workspace, with them as its owner. */
export async function createEvent(_prev: EventFormState, formData: FormData): Promise<EventFormState> {
  const user = await requireUser();
  const fields = readEventFields(formData);
  if ("error" in fields) return fields;

  const eventId = await prisma.$transaction(async (tx) => {
    const own = await tx.tenantMember.findFirst({
      where: { userId: user.id, role: "OWNER" },
      orderBy: { createdAt: "asc" },
      select: { tenantId: true },
    });
    const tenantId =
      own?.tenantId ??
      (
        await tx.tenant.create({
          data: {
            name: `${user.name}'s events`,
            slug: `workspace-${randomBytes(4).toString("hex")}`,
            members: { create: { userId: user.id, role: "OWNER" } },
          },
          select: { id: true },
        })
      ).id;
    const event = await tx.event.create({
      data: {
        tenantId,
        ...fields,
        members: {
          create: {
            userId: user.id,
            name: user.name,
            phoneNumber: user.phoneNumber,
            role: "OWNER",
            joinedAt: new Date(),
          },
        },
      },
      select: { id: true },
    });
    return event.id;
  });

  (await cookies()).set(CURRENT_EVENT_COOKIE, eventId, COOKIE_OPTIONS);
  revalidatePath("/", "layout");
  redirect("/");
}

/** Edits the current event's details. Owners and admins only. */
export async function updateEvent(_prev: EventFormState, formData: FormData): Promise<EventFormState> {
  const scope = await requireEvent();
  if (!can(scope.role, "event:edit")) return { error: NOT_ALLOWED };
  const fields = readEventFields(formData);
  if ("error" in fields) return fields;

  await prisma.event.update({ where: { id: scope.eventId }, data: fields });
  revalidatePath("/", "layout");
  redirect("/");
}
