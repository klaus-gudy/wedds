import { cache } from "react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { readSessionUser } from "@/lib/session";

export type CurrentUser = { id: string; name: string; phoneNumber: string };

/** Reads the session once per request, however many components ask. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => readSessionUser());

/** The signed-in user, or a redirect to the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

/**
 * The event the user is working on: for now, the one they joined first.
 * Switching between events comes with the move to Postgres for event data.
 */
export const getCurrentEvent = cache(async (userId: string) => {
  const membership = await prisma.eventMember.findFirst({
    where: { userId },
    orderBy: [{ joinedAt: "asc" }, { createdAt: "asc" }],
    select: {
      role: true,
      event: {
        select: { id: true, tenantId: true, type: true, name: true, eventDate: true, venue: true },
      },
    },
  });
  return membership ? { ...membership.event, role: membership.role } : null;
});
