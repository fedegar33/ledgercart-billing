import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
import { prisma } from "@/lib/prisma";
import { sumBy } from "@/lib/utils";
import { getAllOrders } from "@/services/orderQuery";

export async function reconcileAllInvoices() {
  const orders = await getAllOrders();
  let updated = 0;
  let adjusted = 0;

  for (const o of orders) {
    const inv = o.invoice;
    if (!inv) continue;

    const can = calculateCanonicalTotals(
      o.items,
      o.discountPercent,
      o.taxRatePercent,
    );

    if (inv.status !== "ISSUED") {
      if (inv.totalCents !== can.totalCents) {
        await prisma.invoice.update({
          where: {
            id: inv.id,
          },
          data: can,
        });
        updated++;
      }
      continue;
    }

    const adj = sumBy(inv.adjustments, (a) => a.amountCents);
    const delta = can.totalCents - (inv.totalCents + adj);
    if (delta === 0) continue;

    await prisma.reconciliationAdjustments.create({
      data: {
        invoiceId: inv.id,
        amountCents: delta,
        reason: "Rounding fix",
        idempotencyKey: "reconcile" + inv.id,
      },
    });
    adjusted++;
  }
  return {
    updated,
    adjusted,
  };
}

if (!process.env.VITEST) {
  reconcileAllInvoices()
    .then(console.log)
    .finally(() => prisma.$disconnect());
}
