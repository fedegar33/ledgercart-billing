import { PrismaClient } from "@prisma/client";
import { calculateCanonicalTotals } from "../src/lib/pricing/canonicalPricing";

export async function reconcileAllInvoices(db: PrismaClient) {
  const orders = await db.order.findMany({
    include: {
      items: true,
      invoice: { include: { adjustments: true } },
    },
    orderBy: { id: "asc" },
  });

  let updatedMutable = 0;
  let adjustedIssued = 0;
  let unchanged = 0;

  for (const order of orders) {
    const invoice = order.invoice;
    if (!invoice) continue;

    const canonical = calculateCanonicalTotals(
      order.items,
      order.discountPercent,
      order.taxRatePercent
    );

    if (invoice.status === "DRAFT" || invoice.status === "PENDING") {
      if (invoice.totalCents === canonical.totalCents && invoice.taxCents === canonical.taxCents && invoice.discountCents === canonical.discountCents) {
        unchanged++;
        continue;
      }
      await db.invoice.update({ where: { id: invoice.id }, data: canonical });
      updatedMutable++;
    } else if (invoice.status === "ISSUED") {
      const existingAdj = invoice.adjustments.reduce((s, a) => s + a.amountCents, 0);
      const delta = canonical.totalCents - (invoice.totalCents + existingAdj);
      if (delta === 0) {
        unchanged++;
        continue;
      }
      await db.reconciliationAdjustment.create({
        data: {
          invoiceId: invoice.id,
          amountCents: delta,
          reason: `Canonical rounding reconciliation (${invoice.totalCents}c -> ${canonical.totalCents}c)`,
          idempotencyKey: `reconcile:${invoice.id}:${invoice.totalCents}:${canonical.totalCents}`,
        },
      });
      adjustedIssued++;
    }
  }

  return { inspected: orders.length, updatedMutable, adjustedIssued, unchanged };
}

if (process.argv[1]?.endsWith("reconcileInvoices.ts")) {
  const prisma = new PrismaClient();
  reconcileAllInvoices(prisma)
    .then((res) => console.log("Reconciliation result:", res))
    .finally(() => prisma.$disconnect());
}
