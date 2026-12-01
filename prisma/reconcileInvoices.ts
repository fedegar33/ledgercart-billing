import { PrismaClient } from "@prisma/client";
import { calculateCanonicalTotals } from "../src/lib/pricing/canonicalPricing";

export async function reconcileAllInvoices(db: PrismaClient) {
  const orders = await db.order.findMany({
    include: { items: true, invoice: { include: { adjustments: true } } },
    orderBy: { id: "asc" },
  });

  const updated: string[] = [];
  const adjusted: string[] = [];

  for (const order of orders) {
    const invoice = order.invoice;
    if (!invoice) continue;

    const canonical = calculateCanonicalTotals(
      order.items,
      order.discountPercent,
      order.taxRatePercent
    );

    if (invoice.status !== "ISSUED") {
      const hasDiff =
        invoice.discountCents !== canonical.discountCents ||
        invoice.taxCents !== canonical.taxCents ||
        invoice.totalCents !== canonical.totalCents;

      if (hasDiff) {
        await db.invoice.update({ where: { id: invoice.id }, data: canonical });
        updated.push(order.id);
      }
      continue;
    }

    const existingAdj = invoice.adjustments.reduce(
      (sum, a) => sum + a.amountCents,
      0
    );
    const delta = canonical.totalCents - (invoice.totalCents + existingAdj);
    if (delta === 0) continue;

    await db.reconciliationAdjustment.create({
      data: {
        invoiceId: invoice.id,
        amountCents: delta,
        reason: `Canonical rounding (${invoice.totalCents}c -> ${canonical.totalCents}c)`,
        idempotencyKey: `reconcile:${invoice.id}:${invoice.totalCents}:${canonical.totalCents}`,
      },
    });
    adjusted.push(order.id);
  }

  return { updated, adjusted };
}

if (process.argv[1]?.endsWith("reconcileInvoices.ts")) {
  const prisma = new PrismaClient();
  reconcileAllInvoices(prisma)
    .then((res) => console.log("Reconciliation result:", res))
    .finally(() => prisma.$disconnect());
}
