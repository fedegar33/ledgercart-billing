import { prisma } from "../src/lib/prisma";
import { calculateCanonicalTotals } from "../src/lib/pricing/canonicalPricing";
import { sumBy } from "../src/lib/utils";

export async function reconcileAllInvoices() {
  const orders = await prisma.order.findMany({
    include: {
      items: true,
      invoice: { include: { adjustments: true } },
    },
  });
  let updated = 0;
  let adjusted = 0;

  for (const o of orders) {
    const inv = o.invoice;
    if (!inv) continue;

    const can = calculateCanonicalTotals(
      o.items,
      o.discountPercent,
      o.taxRatePercent
    );

    if (inv.status !== "ISSUED") {
      if (inv.totalCents !== can.totalCents) {
        await prisma.invoice.update({ where: { id: inv.id }, data: can });
        updated++;
      }
      continue;
    }

    const adj = sumBy(inv.adjustments, (a) => a.amountCents);
    const delta = can.totalCents - (inv.totalCents + adj);
    if (delta === 0) continue;

    await prisma.reconciliationAdjustment.create({
      data: {
        invoiceId: inv.id,
        amountCents: delta,
        reason: "Rounding fix",
        idempotencyKey: `reconcile:${inv.id}`,
      },
    });
    adjusted++;
  }
  return { updated, adjusted };
}

if (process.argv[1]?.endsWith("reconcileInvoices.ts")) {
  reconcileAllInvoices()
    .then(console.log)
    .finally(() => prisma.$disconnect());
}
