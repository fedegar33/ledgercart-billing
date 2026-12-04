export interface OrderWebhookSource {
  id: string;
  status: string;
}

export interface OrderWebhookTotals {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}

export interface OrderWebhookPayload {
  event: "order.calculated";
  orderId: string;
  status: string;
  currency: "USD";
  totalCents: number;
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  timestamp: string;
}

/** Guards the outbound webhook contract by rejecting fractional cent values. */
function assertIntegerCents(field: string, value: number): number {
  if (!Number.isInteger(value)) {
    throw new RangeError(`Webhook field ${field} must be an integer number of cents`);
  }
  return value;
}

/**
 * Builds the outbound `order.calculated` webhook payload (USD) from API totals,
 * enforcing integer-cent values for all monetary fields.
 */
export function buildOrderWebhookPayload(
  order: OrderWebhookSource,
  totals: OrderWebhookTotals,
  timestamp: Date = new Date()
): OrderWebhookPayload {
  return {
    event: "order.calculated",
    orderId: order.id,
    status: order.status,
    currency: "USD",
    totalCents: assertIntegerCents("totalCents", totals.totalCents),
    subtotalCents: assertIntegerCents("subtotalCents", totals.subtotalCents),
    discountCents: assertIntegerCents("discountCents", totals.discountCents),
    taxCents: assertIntegerCents("taxCents", totals.taxCents),
    timestamp: timestamp.toISOString(),
  };
}
