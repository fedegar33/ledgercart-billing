import { sumBy } from "@/lib/utils";

export interface PricingLineItem {
  unitPriceCents: number;
  quantity: number;
}

export function calculateCanonicalTotals(
  items: PricingLineItem[],
  discountPercent: number,
  taxRatePercent: number
) {
  const subtotalCents = sumBy(items, (i) => i.unitPriceCents * i.quantity);
  const discountCents = Math.round((subtotalCents * discountPercent) / 100);
  const netCents = subtotalCents - discountCents;
  const taxCents = Math.round((netCents * taxRatePercent) / 100);
  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents: netCents + taxCents,
  };
}

export type CanonicalTotals = ReturnType<typeof calculateCanonicalTotals>;
