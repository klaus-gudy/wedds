import type { EventType } from "@/generated/prisma/enums";

export const EVENT_TYPES: Record<EventType, string> = {
  WEDDING: "Wedding",
  SENDOFF: "Send-off",
  KITCHEN_PARTY: "Kitchen party",
  ENGAGEMENT: "Engagement",
  BIRTHDAY: "Birthday",
  FUNERAL: "Funeral",
  OTHER: "Other",
};

export function isEventType(value: string): value is EventType {
  return value in EVENT_TYPES;
}
