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

export function calculateOrderApiTotals(
  items: PricingLineItem[],
  discountPercent: number,
  taxRatePercent: number,
): OrderApiTotals {
  return calculateCanonicalTotals(items, discountPercent, taxRatePercent);
}
