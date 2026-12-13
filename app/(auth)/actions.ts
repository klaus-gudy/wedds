"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isEventType } from "@/lib/events";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  hashPassword,
  verifyAgainstDummy,
  verifyPassword,
} from "@/lib/password";
import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { createSession, destroySession } from "@/lib/session";

export type AuthFormState = { error?: string };

function field(formData: FormData, key: string, max = 200): string {
  return String(formData.get(key) ?? "").trim().slice(0, max);
}

/** Only same-site paths, so a crafted ?next= cannot send people elsewhere. */
function safeNext(value: FormDataEntryValue | null): string {
  const next = String(value ?? "");
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}

function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "workspace"}-${randomBytes(3).toString("hex")}`;
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const name = field(formData, "name", 120);
  const phoneNumber = normalizePhone(field(formData, "phone", 30));
  const password = String(formData.get("password") ?? "");
  const eventType = field(formData, "event_type");
  const eventName = field(formData, "event_name", 120);
  const eventDate = field(formData, "event_date", 10);

  if (!name) return { error: "Enter your name." };
  if (!phoneNumber) return { error: "Enter a valid phone number, like 0754 123 456." };
  if (password.length < PASSWORD_MIN_LENGTH) {
    return { error: `Use a password of at least ${PASSWORD_MIN_LENGTH} characters.` };
  }
  if (password.length > PASSWORD_MAX_LENGTH) return { error: "That password is too long." };
  if (!isEventType(eventType)) return { error: "Choose what kind of event it is." };
  if (!eventName) return { error: "Give your event a name, like “Neema & Baraka”." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate) || Number.isNaN(Date.parse(eventDate))) {
    return { error: "Enter the date of the event." };
  }

  const passwordHash = await hashPassword(password);
  let userId: string;
  try {
    // Account, personal workspace, first event and ownership, all or nothing.
    userId = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({ data: { name, phoneNumber, passwordHash } });
      const tenant = await tx.tenant.create({
        data: {
          name: `${name}'s events`,
          slug: slugify(name),
          members: { create: { userId: user.id, role: "OWNER" } },
        },
      });
      await tx.event.create({
        data: {
          tenantId: tenant.id,
          type: eventType,
          name: eventName,
          eventDate: new Date(`${eventDate}T00:00:00Z`),
          members: {
            // tenantId comes from the event through the (eventId, tenantId) relation.
            create: {
              userId: user.id,
              name,
              phoneNumber,
              role: "OWNER",
              joinedAt: new Date(),
            },
          },
        },
      });
      return user.id;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "An account with this phone number already exists. Sign in instead." };
    }
    throw error;
  }

  await createSession(userId, (await headers()).get("user-agent"));
  redirect("/");
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const phoneNumber = normalizePhone(field(formData, "phone", 30));
  const password = String(formData.get("password") ?? "").slice(0, PASSWORD_MAX_LENGTH);
  const wrong = { error: "That phone number and password don’t match." };

  if (!phoneNumber || !password) return wrong;

  const user = await prisma.user.findUnique({
    where: { phoneNumber },
    select: { id: true, passwordHash: true },
  });
  const ok = user
    ? await verifyPassword(password, user.passwordHash)
    : await verifyAgainstDummy(password);
  if (!user || !ok) return wrong;

  await createSession(user.id, (await headers()).get("user-agent"));
  redirect(safeNext(formData.get("next")));
}

export async function signOut(): Promise<void> {
  await destroySession();
  redirect("/sign-in");
}
