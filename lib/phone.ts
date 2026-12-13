/**
 * Phone numbers are stored in E.164 form (+255754210118) so that the same
 * person typed as "0754 210 118", "754210118" or "+255 754 210 118" is one
 * number. Local numbers are assumed to be Tanzanian.
 */
const DEFAULT_COUNTRY_CODE = "255";

/** Returns the E.164 form, or null if it does not look like a phone number. */
export function normalizePhone(input: string): string | null {
  const trimmed = input.trim();
  const hasPlus = trimmed.startsWith("+") || trimmed.startsWith("00");
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("00")) digits = digits.slice(2);

  if (!hasPlus) {
    if (digits.startsWith(DEFAULT_COUNTRY_CODE) && digits.length === 12) {
      // 255754210118
    } else if (digits.startsWith("0") && digits.length === 10) {
      digits = DEFAULT_COUNTRY_CODE + digits.slice(1); // 0754210118
    } else if (digits.length === 9) {
      digits = DEFAULT_COUNTRY_CODE + digits; // 754210118
    } else {
      return null;
    }
  }

  if (!/^[1-9]\d{7,14}$/.test(digits)) return null;
  // Tanzanian mobile numbers are +255 followed by 6 or 7 and eight digits.
  if (digits.startsWith(DEFAULT_COUNTRY_CODE) && !/^255[67]\d{8}$/.test(digits)) return null;
  return `+${digits}`;
}

/** +255754210118 → "0754 210 118" for Tanzanian numbers, else unchanged. */
export function formatPhone(e164: string): string {
  const match = /^\+255(\d{3})(\d{3})(\d{3})$/.exec(e164);
  return match ? `0${match[1]} ${match[2]} ${match[3]}` : e164;
}
