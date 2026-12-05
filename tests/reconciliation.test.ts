import { afterAll, describe, expect, it } from "vitest";
import { calculateCartDisplay } from "@/lib/formatters/cartMath";
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
import { prisma } from "@/lib/prisma";
import { buildInvoiceAmounts } from "@/services/invoiceService";
import { calculateOrderApiTotals } from "@/services/orderPricingService";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";
import { reconcileAllInvoices } from "../prisma/reconcileInvoices";

afterAll(() => prisma.$disconnect());

describe("Billing reconciliation", () => {
  it("proves 0-cent parity across all layers, ISSUED immutability, and idempotency", async () => {
    const orders = await prisma.order.findMany({
      include: { items: true, invoice: { include: { adjustments: true } } },
    });
    const issuedOriginals: Record<string, number> = { A01: 1980, A04: 1400, A05: 920, A08: 4051 };
    const expectedDrifted: Record<string, number> = { A04: 1399, A05: 919, A06: 3290, A07: 273, A08: 4050 };

    for (const o of orders) {
      const canonical = calculateCanonicalTotals(o.items, o.discountPercent, o.taxRatePercent).totalCents;
      const api = calculateOrderApiTotals(o.items, o.discountPercent, o.taxRatePercent);
      const inv = o.invoice!;
      const adjSum = inv.adjustments.reduce((s, a) => s + a.amountCents, 0);

      if (expectedDrifted[o.id]) expect(canonical).toBe(expectedDrifted[o.id]);
      expect(calculateCartDisplay(o.items, o.discountPercent, o.taxRatePercent).totalCents).toBe(canonical);
      expect(api.totalCents).toBe(canonical);
      expect(buildInvoiceAmounts(o.items, o.discountPercent, o.taxRatePercent).totalCents).toBe(canonical);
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
