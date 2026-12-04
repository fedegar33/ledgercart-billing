import { afterAll, describe, expect, it } from "vitest";
import { calculateCartDisplay } from "@/lib/formatters/cartMath";
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
import { prisma } from "@/lib/prisma";
import { buildInvoiceAmounts } from "@/services/invoiceService";
import { calculateOrderApiTotals } from "@/services/orderPricing";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";
import { reconcileAllInvoices } from "../prisma/reconcileInvoices";

afterAll(() => prisma.$disconnect());

describe("Pricing reconciliation & immutability", () => {
  it("matches UI, API, Invoice, and Webhook to 0 cents on fractional orders", () => {
    for (const [price, disc, tax, expected] of [
      [333, 15, 8.25, 919],
      [499, 15, 10, 1399],
    ]) {
      const items = Array.from({ length: 3 }, () => ({ unitPriceCents: price, quantity: 1 }));
      const api = calculateOrderApiTotals(items, disc, tax);

      expect(calculateCanonicalTotals(items, disc, tax).totalCents).toBe(expected);
      expect(calculateCartDisplay(items, disc, tax).totalCents).toBe(expected);
      expect(api.totalCents).toBe(expected);
      expect(buildInvoiceAmounts(items, disc, tax).totalCents).toBe(expected);
      expect(buildOrderWebhookPayload({ id: "A99", status: "DRAFT" }, api).totalCents).toBe(expected);
    }
  });

  it("enforces zero-cent reconciliation, ISSUED immutability, and backfill idempotency", async () => {
    const orders = await prisma.order.findMany({
      include: { items: true, invoice: { include: { adjustments: true } } },
    });
    const issuedOriginals: Record<string, number> = { A01: 1980, A04: 1400, A05: 920, A08: 4051 };

    for (const order of orders) {
      const canonical = calculateCanonicalTotals(order.items, order.discountPercent, order.taxRatePercent).totalCents;
      const inv = order.invoice!;
      const adjSum = inv.adjustments.reduce((sum, a) => sum + a.amountCents, 0);

      if (inv.status === "ISSUED") {
        expect(inv.totalCents).toBe(issuedOriginals[order.id]);
        expect(inv.totalCents + adjSum).toBe(canonical);
      } else {
        expect(inv.totalCents).toBe(canonical);
        expect(inv.adjustments).toHaveLength(0);
      }
    }

    expect(await reconcileAllInvoices(prisma)).toEqual({ updated: [], adjusted: [] });
  });
});
