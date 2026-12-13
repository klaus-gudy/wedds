export const PAYMENT_METHODS = {
  mpesa: "M-Pesa",
  mixx: "Mixx by Yas",
  airtel: "Airtel Money",
  halopesa: "HaloPesa",
  cash: "Cash",
  bank: "Bank transfer",
} as const;

export type PaymentMethod = keyof typeof PAYMENT_METHODS;

export const CARD_TYPES = {
  single: "Single",
  double: "Double",
  vip: "VIP",
} as const;

export type CardType = keyof typeof CARD_TYPES;

export const SIDES = { bride: "Bride’s side", groom: "Groom’s side" } as const;
export type Side = keyof typeof SIDES;

const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** 1500000 → "1,500,000" */
export function formatAmount(amount: number): string {
  return money.format(amount);
}

/** 1500000 → "TZS 1,500,000" */
export function formatTZS(amount: number): string {
  return `TZS ${money.format(amount)}`;
}

/** 13280000 → "13.3M", 450000 → "450K" */
export function formatCompact(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}K`;
  return String(amount);
}

/** Reads "1,500,000", "1 500 000" or "1500000" as a whole number of shillings. */
export function parseAmount(value: FormDataEntryValue | null): number {
  const digits = String(value ?? "").replace(/[\s,]/g, "");
  if (!/^\d+$/.test(digits)) return NaN;
  return Number(digits);
}

/** "0754 210 118" → "255754210118", for wa.me and sms: links. */
export function internationalPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("255")) return digits;
  if (digits.startsWith("0")) return `255${digits.slice(1)}`;
  return digits;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("");
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const shortDateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2027-02-14" → "14 Feb 2027" */
export function formatDate(isoDate: string): string {
  return dateFmt.format(new Date(`${isoDate.slice(0, 10)}T00:00:00Z`));
}

/** "2026-12-08" → "8 Dec" */
export function formatShortDate(isoDate: string): string {
  return shortDateFmt.format(new Date(`${isoDate.slice(0, 10)}T00:00:00Z`));
}

/** Today's date as "YYYY-MM-DD" in local time. */
export function todayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

export function daysUntil(isoDate: string, fromIso = todayIso()): number {
  const ms =
    new Date(`${isoDate}T00:00:00Z`).getTime() -
    new Date(`${fromIso}T00:00:00Z`).getTime();
  return Math.round(ms / 86_400_000);
}
