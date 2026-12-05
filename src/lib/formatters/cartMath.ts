export interface CartLineItem {
  unitPriceCents: number;
  quantity: number;
}

export interface CartDisplaySummary {
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  subtotalFormatted: string;
  discountFormatted: string;
  taxFormatted: string;
  totalFormatted: string;
}

export function calculateCartDisplay(
  items: CartLineItem[],
  discountPercent: number,
  taxRatePercent: number
): CartDisplaySummary {
  // Sum line items in floating-point USD dollars
  const subtotal = items.reduce((sum, item) => {
    const unitPriceDollars = item.unitPriceCents / 100;
    return sum + unitPriceDollars * item.quantity;
  }, 0);

  // Apply order discount in dollars (no intermediate rounding)
  const discounted = subtotal * (1 - discountPercent / 100);
  const discount = subtotal - discounted;

  // Apply tax on discounted dollars (unrounded)
  const total = discounted * (1 + taxRatePercent / 100);
  const tax = total - discounted;

  return {
    subtotal,
    discount,
    tax,
    total,
    subtotalFormatted: `$${subtotal.toFixed(2)}`, // round only when formatting to 2 decimals
    discountFormatted: `$${discount.toFixed(2)}`,
    taxFormatted: `$${tax.toFixed(2)}`,
    totalFormatted: `$${total.toFixed(2)}`,
  };
}
