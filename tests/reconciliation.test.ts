import { afterAll, describe, expect, it } from "vitest";
import { calculateCartDisplay } from "@/lib/formatters/cartMath";
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
import { prisma } from "@/lib/prisma";
import { sumBy } from "@/lib/utils";
import { buildInvoiceAmounts } from "@/services/invoiceService";
import { calculateOrderApiTotals } from "@/services/orderPricingService";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";
import { reconcileAllInvoices } from "../prisma/reconcileInvoices";

afterAll(() => prisma.$disconnect());

describe("reconciliation", () => {
  it("keeps 0c parity, ISSUED immutability, and idempotency", async () => {
    const orders = await prisma.order.findMany({
      include: { items: true, invoice: { include: { adjustments: true } } },
    });

    for (const o of orders) {
      const args = [o.items, o.discountPercent, o.taxRatePercent] as const;
      const c = calculateCanonicalTotals(...args).totalCents;
      const api = calculateOrderApiTotals(...args);
      const inv = o.invoice!;
      const adj = sumBy(inv.adjustments, (a) => a.amountCents);

      expect([
        calculateCartDisplay(...args).totalCents,
        api.totalCents,
        buildInvoiceAmounts(...args).totalCents,
        buildOrderWebhookPayload(o, api).totalCents,
      ]).toEqual([c, c, c, c]);

      expect(inv.totalCents + adj).toBe(c);
      if (inv.status !== "ISSUED") expect(inv.adjustments).toHaveLength(0);
      if (o.id === "A05") expect(inv.totalCents).toBe(920);
    }

    expect(await reconcileAllInvoices()).toEqual({ updated: [], adjusted: [] });
  });
});
