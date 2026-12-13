import type { EventRole } from "@/generated/prisma/enums";

export const ROLE_LABELS: Record<EventRole, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  TREASURER: "Treasurer",
  MEMBER: "Member",
};

export type Permission = "event:edit" | "money:record" | "card:issue" | "contributor:add";

// Who on the committee may do what. Everyone on the committee can see the
// event's contributors and payments.
const ALLOWED: Record<Permission, readonly EventRole[]> = {
  "event:edit": ["OWNER", "ADMIN"],
  "money:record": ["OWNER", "ADMIN", "TREASURER"],
  "card:issue": ["OWNER", "ADMIN", "TREASURER"],
  "contributor:add": ["OWNER", "ADMIN", "TREASURER", "MEMBER"],
};

export function can(role: EventRole, permission: Permission): boolean {
  return ALLOWED[permission].includes(role);
}

export const NOT_ALLOWED = "Your role on this event’s committee can’t do that. Ask the owner.";
