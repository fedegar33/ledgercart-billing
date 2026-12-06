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

describe("Billing reconciliation", () => {
  it("proves 0-cent parity, ISSUED immutability, and idempotency", async () => {
    const orders = await prisma.order.findMany({
      include: { items: true, invoice: { include: { adjustments: true } } },
    });
    const issuedOriginals: Record<string, number> = {
      A01: 1980,
      A04: 1400,
      A05: 920,
      A08: 4051,
    };

    for (const o of orders) {
      const args = [o.items, o.discountPercent, o.taxRatePercent] as const;
      const canonical = calculateCanonicalTotals(...args).totalCents;
      const api = calculateOrderApiTotals(...args);
      const inv = o.invoice!;
      const adjSum = sumBy(inv.adjustments, (a) => a.amountCents);

      expect(calculateCartDisplay(...args).totalCents).toBe(canonical);
      expect(api.totalCents).toBe(canonical);
      expect(buildInvoiceAmounts(...args).totalCents).toBe(canonical);
      expect(buildOrderWebhookPayload(o, api).totalCents).toBe(canonical);

      if (inv.status === "ISSUED") {
        expect(inv.totalCents).toBe(issuedOriginals[o.id]);
        expect(inv.totalCents + adjSum).toBe(canonical);
      } else {
        expect(inv.totalCents).toBe(canonical);
        expect(inv.adjustments).toHaveLength(0);
      }
    }

    expect(await reconcileAllInvoices()).toEqual({ updated: [], adjusted: [] });
  });
});
