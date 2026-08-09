// Contact constants — single source of truth for phone numbers, email, and social links
// Values can be overridden via NEXT_PUBLIC_* env vars

export const COUNTRY_CODE = "+7";

export const PHONE_RAW = process.env.NEXT_PUBLIC_PHONE_RAW || "+79490892272";
export const PHONE_DISPLAY = process.env.NEXT_PUBLIC_PHONE_DISPLAY || "+7 (949) 089-22-72";

export const PHONE_2_RAW = process.env.NEXT_PUBLIC_PHONE_2_RAW || "+79490892272";
export const PHONE_2_DISPLAY = process.env.NEXT_PUBLIC_PHONE_2_DISPLAY || "+7 (949) 089-22-72";

export const EMAIL = process.env.NEXT_PUBLIC_EMAIL || "liquid.don@mail.ru";

export const SUPPORT_BOT_URL = process.env.NEXT_PUBLIC_SUPPORT_BOT_URL || "https://t.me/liquid_clean_bot";
export const CHANNEL_URL = process.env.NEXT_PUBLIC_CHANNEL_URL || "https://t.me/liquid_clean";
export const SUPPORT_URL = process.env.NEXT_PUBLIC_SUPPORT_URL || "https://t.me/liquid_ops";

export function formatPhone(digits: string): string {
  const d = digits.replace(/\D/g, "").slice(0, 10);
  if (d.length < 10) return `${COUNTRY_CODE} ${digits}`;
  return `${COUNTRY_CODE} (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8, 10)}`;
}

export function telegramUrl(username: string): string {
  return `https://t.me/${username.replace("@", "")}`;
}
