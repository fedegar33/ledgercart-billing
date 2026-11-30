export interface PricingLineItem {
  unitPriceCents: number;
  quantity: number;
}

export interface CanonicalTotals {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}

export function calculateCanonicalTotals(
  items: PricingLineItem[],
  discountPercent: number,
  taxRatePercent: number
): CanonicalTotals {
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );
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
