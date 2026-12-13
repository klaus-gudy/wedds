import type { EventType } from "@/generated/prisma/enums";
import { eventTitleSw } from "@/lib/events";
import {
  PAYMENT_METHODS,
  type PaymentMethod,
  firstName,
  formatDate,
  formatTZS,
  internationalPhone,
} from "@/lib/format";

type EventForMessage = {
  type: EventType;
  name: string;
  event_date: string;
  payment_instructions: string;
};

/** Kiswahili thank-you sent after a payment is recorded. */
export function thankYouMessage(opts: {
  name: string;
  amount: number;
  method: PaymentMethod;
  pledged: number;
  paidTotal: number;
  event: EventForMessage;
}): string {
  const how =
    opts.method === "cash" ? "taslimu" : `kupitia ${PAYMENT_METHODS[opts.method]}`;
  const balance = opts.pledged - opts.paidTotal;
  const status =
    opts.pledged === 0
      ? ""
      : balance <= 0
        ? ` Ahadi yako ya ${formatTZS(opts.pledged)} imekamilika.`
        : ` Salio la ahadi yako ni ${formatTZS(balance)}.`;
  return (
    `Asante sana ${firstName(opts.name)}! Tumepokea mchango wako wa ${formatTZS(opts.amount)} ${how}.` +
    `${status} Mungu akubariki. — Kamati ya ${eventTitleSw(opts.event)}`
  );
}

/** Kiswahili reminder for someone with an unpaid pledge balance. */
export function reminderMessage(opts: {
  name: string;
  pledged: number;
  balance: number;
  event: EventForMessage;
}): string {
  const howToPay = opts.event.payment_instructions
    ? ` Unaweza kulipa kupitia ${opts.event.payment_instructions}.`
    : "";
  return (
    `Habari ${firstName(opts.name)}, tunakushukuru kwa ahadi yako ya ${formatTZS(opts.pledged)} ` +
    `kwa ${eventTitleSw(opts.event)} (${formatDate(opts.event.event_date)}). ` +
    `Salio ni ${formatTZS(opts.balance)}.${howToPay} Asante!`
  );
}

export function whatsappLink(phone: string, text: string): string {
  return `https://wa.me/${internationalPhone(phone)}?text=${encodeURIComponent(text)}`;
}

export function smsLink(phone: string, text: string): string {
  return `sms:+${internationalPhone(phone)}?body=${encodeURIComponent(text)}`;
}
