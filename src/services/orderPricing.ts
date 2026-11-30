import {
  calculateCanonicalTotals,
  type CanonicalTotals,
  type PricingLineItem,
} from "@/lib/pricing/canonicalPricing";

export type { PricingLineItem };
export type OrderApiTotals = CanonicalTotals;

export function calculateOrderApiTotals(
  items: PricingLineItem[],
  discountPercent: number,
  taxRatePercent: number
): OrderApiTotals {
  return calculateCanonicalTotals(items, discountPercent, taxRatePercent);
}
