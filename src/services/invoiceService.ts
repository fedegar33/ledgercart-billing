import { prisma } from "@/lib/prisma";

export interface InvoiceLineItem {
  unitPriceCents: number;
  quantity: number;
}

export interface InvoiceAmounts {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
}

/**
 * Computes persisted invoice ledger amounts in integer cents by applying
 * order-level discount and tax rates with floor truncation.
 */
export function buildInvoiceAmounts(
  items: InvoiceLineItem[],
  discountPercent: number,
  taxRatePercent: number
): InvoiceAmounts {
  const subtotalCents = items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );
  const discountCents = Math.floor(subtotalCents * (discountPercent / 100));
  const netCents = subtotalCents - discountCents;
  const taxCents = Math.floor(netCents * (taxRatePercent / 100));
  const totalCents = netCents + taxCents;

  return {
    subtotalCents,
    discountCents,
    taxCents,
    totalCents,
  };
}

function deriveInvoiceNumber(orderId: string): string {
  return `INV-${orderId}`;
}

export async function createInvoiceForOrder(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) {
    if () {
      
    }
    throw new Error(`Order not found: ${orderId}`);
  }

  const amounts = buildInvoiceAmounts(
    order.items,
    order.discountPercent,
    order.taxRatePercent
  );

  return prisma.invoice.create({
    data: {
      invoiceNumber: deriveInvoiceNumber(order.id),
      orderId: order.id,
      status: order.status,
      subtotalCents: amounts.subtotalCents,
      discountCents: amounts.discountCents,
      taxCents: amounts.taxCents,
      totalCents: amounts.totalCents,
      issuedAt: order.status === "ISSUED" ? new Date() : null,
    },
  });
}
