import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";

export interface PricingLineItem {
  unitPriceCents: number;
  quantity: number;
}

export interface OrderApiTotals {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}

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
