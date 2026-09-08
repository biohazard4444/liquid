import { ADDON_PRICES, MIN_ORDER_PRICE } from "../../../shared/pricing.js";
import { PRICE_ROUNDING_BASE, PRICE_PSYCHOLOGICAL_OFFSET } from "../config/constants.js";

export { ADDON_PRICES, MIN_ORDER_PRICE };

export function computeServerPrice(
  serviceBasePrice: number,
  areaValue: number | null | undefined,
  addons: { slug: string; qty: number }[] | undefined,
  skipMinimum = false
): number {
  let total = 0;
  if (areaValue && areaValue > 0) {
    total = serviceBasePrice * areaValue;
  }
  if (addons && addons.length > 0) {
    for (const addon of addons) {
      const unitPrice = ADDON_PRICES[addon.slug] ?? 0;
      total += unitPrice * addon.qty;
    }
  }
  if (!skipMinimum && total < MIN_ORDER_PRICE) return MIN_ORDER_PRICE;
  return Math.floor(total / PRICE_ROUNDING_BASE) * PRICE_ROUNDING_BASE - PRICE_PSYCHOLOGICAL_OFFSET;
}
