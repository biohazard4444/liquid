import { areaServices, additionalServices, MIN_PRICE } from "@/constants/calculator-data";

type PriceResolver = (slug: string) => number;

/**
 * Calculate price for the main area-based service.
 * Returns: pricePerUnit × area (rounded to integer).
 * If getAreaPrice is provided, uses it instead of static data.
 */
export function calcAreaTotal(
  serviceSlug: string,
  area: number,
  getAreaPrice?: PriceResolver
): number {
  const price = getAreaPrice
    ? getAreaPrice(serviceSlug)
    : areaServices.find((s) => s.slug === serviceSlug)?.pricePerUnit ?? 0;
  return Math.round(area * price);
}

/**
 * Calculate total price for selected additional services.
 * selectedAdditional: { slug: qty } record.
 * If getAddonPrice is provided, uses it instead of static data.
 */
export function calcAdditionalTotal(
  selectedAdditional: Record<string, number>,
  getAddonPrice?: PriceResolver
): number {
  let total = 0;
  for (const [slug, qty] of Object.entries(selectedAdditional)) {
    const price = getAddonPrice
      ? getAddonPrice(slug)
      : additionalServices.find((s) => s.slug === slug)?.pricePerUnit ?? 0;
    total += price * qty;
  }
  return total;
}

/**
 * Round price: floor(price / 100) * 100 - 1
 * e.g. 5666 → 5599, 5300 → 5299, 7500 → 7499
 */
export function roundPrice(price: number): number {
  return Math.floor(price / 100) * 100 - 1;
}

/**
 * Calculate final total price with minimum price rule and rounding.
 * If baseTotal < MIN_PRICE → MIN_PRICE.
 * Otherwise → floor(baseTotal / 100) * 100 - 1 (e.g. 5666 → 5599).
 */
export function calcTotalPrice(
  areaTotal: number,
  additionalTotal: number
): number {
  const baseTotal = areaTotal + additionalTotal;
  if (baseTotal < MIN_PRICE) return MIN_PRICE;
  return roundPrice(baseTotal);
}

/**
 * Toggle an additional service slug in the selection record.
 * If present → removes it. If absent → adds with qty 1.
 * Returns a new record (immutable update).
 */
export function toggleAdditionalSlug(
  prev: Record<string, number>,
  slug: string
): Record<string, number> {
  const next = { ...prev };
  if (next[slug]) {
    delete next[slug];
  } else {
    next[slug] = 1;
  }
  return next;
}

/**
 * Update quantity for an additional service slug.
 * If qty < 1 → removes the slug.
 * Clamps to the service's maxQty.
 * Returns a new record (immutable update).
 */
export function updateAdditionalQtySlug(
  prev: Record<string, number>,
  slug: string,
  qty: number
): Record<string, number> {
  const svc = additionalServices.find((s) => s.slug === slug);
  const max = svc?.maxQty ?? 99;

  if (qty < 1) {
    const next = { ...prev };
    delete next[slug];
    return next;
  }

  return { ...prev, [slug]: Math.min(qty, max) };
}
