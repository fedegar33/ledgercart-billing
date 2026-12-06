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
  it("matches all layers and is idempotent", async () => {
    const orders = await prisma.order.findMany({
      include: { items: true, invoice: { include: { adjustments: true } } },
    });

    for (const o of orders) {
      const a = [o.items, o.discountPercent, o.taxRatePercent] as const;
      const c = calculateCanonicalTotals(...a).totalCents;
      const api = calculateOrderApiTotals(...a);
      const inv = o.invoice!;
      const adj = sumBy(inv.adjustments, (x) => x.amountCents);

      expect([
        calculateCartDisplay(...a).totalCents,
        api.totalCents,
        buildInvoiceAmounts(...a).totalCents,
        buildOrderWebhookPayload(o, api).totalCents,
        inv.totalCents + adj,
      ]).toEqual([c, c, c, c, c]);
      if (o.id === "A05") expect(inv.totalCents).toBe(920);
    }

    expect(await reconcileAllInvoices()).toEqual({ updated: 0, adjusted: 0 });
  });
});
