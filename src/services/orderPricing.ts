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
  taxRatePercent: number
): OrderApiTotals {
  let subtotalCents = 0;
  let discountCents = 0;
  let taxCents = 0;
  let totalCents = 0;

  for (const item of items) {
    const lineSubtotal = item.unitPriceCents * item.quantity;
    const lineDiscount = Math.round(lineSubtotal * (discountPercent / 100));
    const lineNet = lineSubtotal - lineDiscount;
    const lineTax = Math.round(lineNet * (taxRatePercent / 100));
    const lineTotal = lineNet + lineTax;

    subtotalCents += lineSubtotal;
    discountCents += lineDiscount;
    taxCents += lineTax;
    totalCents += lineTotal;
  }

  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents,
  };
}
