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

/**
 * Computes storefront cart totals in floating-point USD for checkout display
 * (used by CartSummary) and formats each amount to two decimal places.
 */
export function calculateCartDisplay(
  items: CartLineItem[],
  discountPercent: number,
  taxRatePercent: number
): CartDisplaySummary {
  const subtotal = items.reduce((sum, item) => {
    const unitPriceDollars = item.unitPriceCents / 100;
    return sum + unitPriceDollars * item.quantity;
  }, 0);

  const discounted = subtotal * (1 - discountPercent / 100);
  const discount = subtotal - discounted;
  const total = discounted * (1 + taxRatePercent / 100);
  const tax = total - discounted;

  return {
    subtotal,
    discount,
    tax,
    total,
    subtotalFormatted: `$${subtotal.toFixed(2)}`,
    discountFormatted: `$${discount.toFixed(2)}`,
    taxFormatted: `$${tax.toFixed(2)}`,
    totalFormatted: `$${total.toFixed(2)}`,
  };
}
