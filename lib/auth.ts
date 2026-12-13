import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { EventRole } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { readSessionUser } from "@/lib/session";

export type CurrentUser = { id: string; name: string; phoneNumber: string };

/** Remembers which of the user's events they are working on. */
export const CURRENT_EVENT_COOKIE = "wedds_event";

/** Reads the session once per request, however many components ask. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => readSessionUser());

/** The signed-in user, or a redirect to the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}

/** Every event the user is on the committee of, earliest date first. */
export const getMyEvents = cache(async (userId: string) => {
  const memberships = await prisma.eventMember.findMany({
    where: { userId },
    orderBy: [{ event: { eventDate: "asc" } }, { createdAt: "asc" }],
    select: {
      id: true,
      role: true,
      event: { select: { id: true, tenantId: true, type: true, name: true, eventDate: true, venue: true } },
    },
  });
  return memberships.map(({ id, role, event }) => ({ ...event, memberId: id, role }));
});

/** The event chosen with the switcher, or the user's first one. */
export const getCurrentEvent = cache(async (userId: string) => {
  const events = await getMyEvents(userId);
  const chosen = (await cookies()).get(CURRENT_EVENT_COOKIE)?.value;
  return events.find((event) => event.id === chosen) ?? events[0] ?? null;
});

/** What every event-scoped query and action works within. */
export type EventScope = {
  userId: string;
  eventId: string;
  tenantId: string;
  memberId: string;
  role: EventRole;
};

/**
 * The signed-in user and their current event. Sends them to sign in, or to
 * create an event if they have none. Membership is checked against the
 * database, so the event cookie cannot reach someone else's event.
 */
export const requireEvent = cache(async (): Promise<EventScope> => {
  const user = await requireUser();
  const event = await getCurrentEvent(user.id);
  if (!event) redirect("/events/new");
  return {
    userId: user.id,
    eventId: event.id,
    tenantId: event.tenantId,
    memberId: event.memberId,
    role: event.role,
  };
});
