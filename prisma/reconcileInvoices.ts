import { prisma } from "../src/lib/prisma";
import { calculateCanonicalTotals } from "../src/lib/pricing/canonicalPricing";
import { sumBy } from "../src/lib/utils";

export async function reconcileAllInvoices(db = prisma) {
  // Load every order with its line items, invoice, and prior adjustments
  const orders = await db.order.findMany({
    include: { items: true, invoice: { include: { adjustments: true } } },
    orderBy: { id: "asc" },
  });
  const updated: string[] = [];
  const adjusted: string[] = [];

  for (const order of orders) {
    const inv = order.invoice;
    if (!inv) continue;
    const canonical = calculateCanonicalTotals(order.items, order.discountPercent, order.taxRatePercent);

    // Mutable DRAFT/PENDING invoices: update stored totals in place
    if (inv.status !== "ISSUED") {
      if (inv.discountCents !== canonical.discountCents || inv.taxCents !== canonical.taxCents) {
        await db.invoice.update({ where: { id: inv.id }, data: canonical });
        updated.push(order.id);
      }
      continue;
    }

    // Immutable ISSUED invoices: calculate remaining net-balance delta
    const adjSum = sumBy(inv.adjustments, (a) => a.amountCents);
    const delta = canonical.totalCents - (inv.totalCents + adjSum);
    if (delta === 0) continue;

    // Append adjustment guarded by unique idempotencyKey
    await db.reconciliationAdjustment.create({
      data: { invoiceId: inv.id, amountCents: delta, reason: "Canonical rounding reconciliation", idempotencyKey: `reconcile:${inv.id}` },
    });
    adjusted.push(order.id);
  }
  return { updated, adjusted };
}

// Run directly via `npm run db:reconcile` without triggering on test imports
if (process.argv[1]?.endsWith("reconcileInvoices.ts")) {
  reconcileAllInvoices().then((r) => console.log("Reconciliation:", r)).finally(() => prisma.$disconnect());
}
