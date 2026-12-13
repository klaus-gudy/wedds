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

/** Events where guests come from the bride's or the groom's side. */
export function usesSides(type: EventType): boolean {
  return type === "WEDDING" || type === "ENGAGEMENT";
}

/** "days to the wedding", "days to the event"… */
export function eventNoun(type: EventType): string {
  return type === "OTHER" ? "event" : EVENT_TYPES[type].toLowerCase();
}

/** How the event is named in Kiswahili messages: "Harusi ya Neema & Baraka". */
export function eventTitleSw(event: { type: EventType; name: string }): string {
  switch (event.type) {
    case "WEDDING":
      return `Harusi ya ${event.name}`;
    case "SENDOFF":
      return `Send-off ya ${event.name}`;
    case "KITCHEN_PARTY":
      return `Kitchen party ya ${event.name}`;
    default:
      return event.name;
  }
}
