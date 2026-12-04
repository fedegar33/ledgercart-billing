import {
  calculateCanonicalTotals,
  type CanonicalTotals,
  type PricingLineItem,
} from "@/lib/pricing/canonicalPricing";

export type { PricingLineItem };
export type OrderApiTotals = CanonicalTotals;

/**
 * Computes Order API totals in integer cents (used by /api/orders routes and
 * webhook payloads) via canonical pricing.
 */
export function calculateOrderApiTotals(
  items: PricingLineItem[],
  discountPercent: number,
  taxRatePercent: number
): OrderApiTotals {
  return calculateCanonicalTotals(items, discountPercent, taxRatePercent);
}
