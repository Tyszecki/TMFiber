/** Links to messengers for a phone number written in any format (spaces, dashes, leading +). */

function digits(phone: string | null | undefined): string | null {
  const d = (phone ?? "").replace(/[^\d]/g, "");
  // E.164: at most 15 digits; shorter strings are not usable phone numbers.
  return d.length >= 8 && d.length <= 15 ? d : null;
}

/** WhatsApp chat link (https://wa.me/<digits>), or null for an unusable number. */
export function whatsappUrl(phone: string | null | undefined): string | null {
  const d = digits(phone);
  return d ? `https://wa.me/${d}` : null;
}

/** Telegram link by phone number (https://t.me/+<digits>), or null for an unusable number. */
export function telegramUrl(phone: string | null | undefined): string | null {
  const d = digits(phone);
  return d ? `https://t.me/+${d}` : null;
}
