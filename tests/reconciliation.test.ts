import { PrismaClient } from "@prisma/client";
import { afterAll, describe, expect, it } from "vitest";
import { calculateCartDisplay } from "@/lib/formatters/cartMath";
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";
import { buildInvoiceAmounts } from "@/services/invoiceService";
import { calculateOrderApiTotals } from "@/services/orderPricing";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";
import { reconcileAllInvoices } from "../prisma/reconcileInvoices";

const prisma = new PrismaClient();

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Pricing reconciliation & immutability", () => {
  it("matches UI, API, Invoice, and Webhook to 0 cents on fractional orders", () => {
    const cases = [
      { items: [{ unitPriceCents: 499, quantity: 1 }, { unitPriceCents: 499, quantity: 1 }, { unitPriceCents: 499, quantity: 1 }], disc: 15, tax: 10, expected: 1399 },
      { items: [{ unitPriceCents: 333, quantity: 1 }, { unitPriceCents: 333, quantity: 1 }, { unitPriceCents: 333, quantity: 1 }], disc: 15, tax: 8.25, expected: 919 },
      { items: [{ unitPriceCents: 1999, quantity: 1 }, { unitPriceCents: 749, quantity: 2 }], disc: 12.5, tax: 7.5, expected: 3290 },
      { items: [{ unitPriceCents: 33, quantity: 3 }, { unitPriceCents: 33, quantity: 3 }, { unitPriceCents: 33, quantity: 3 }], disc: 15, tax: 8.5, expected: 273 },
      { items: [{ unitPriceCents: 999, quantity: 1 }, { unitPriceCents: 999, quantity: 1 }, { unitPriceCents: 999, quantity: 1 }, { unitPriceCents: 999, quantity: 1 }], disc: 7, tax: 9, expected: 4050 },
    ];

    for (const c of cases) {
      const canonical = calculateCanonicalTotals(c.items, c.disc, c.tax);
      const cart = calculateCartDisplay(c.items, c.disc, c.tax);
      const api = calculateOrderApiTotals(c.items, c.disc, c.tax);
      const inv = buildInvoiceAmounts(c.items, c.disc, c.tax);
      const webhook = buildOrderWebhookPayload({ id: "ORD-TEST", status: "DRAFT" }, api);

      expect(canonical.totalCents).toBe(c.expected);
      expect(cart.totalCents).toBe(canonical.totalCents);
      expect(api.totalCents).toBe(canonical.totalCents);
      expect(inv.totalCents).toBe(canonical.totalCents);
      expect(webhook.totalCents).toBe(canonical.totalCents);
    }
  });

  it("enforces zero-cent reconciliation, ISSUED immutability, and backfill idempotency", async () => {
    const orders = await prisma.order.findMany({
      include: { items: true, invoice: { include: { adjustments: true } } },
      orderBy: { id: "asc" },
    });

    const immutableOriginals: Record<string, number> = {
      "ORD-1001": 1980,
      "ORD-1004": 1400,
      "ORD-1005": 920,
      "ORD-1008": 4051,
    };

    for (const order of orders) {
      const canonical = calculateCanonicalTotals(order.items, order.discountPercent, order.taxRatePercent);
      const invoice = order.invoice!;
      const adjSum = invoice.adjustments.reduce((s, a) => s + a.amountCents, 0);

      if (invoice.status === "ISSUED") {
        expect(invoice.totalCents).toBe(immutableOriginals[order.id]);
        expect(invoice.totalCents + adjSum).toBe(canonical.totalCents);
      } else {
        expect(invoice.totalCents).toBe(canonical.totalCents);
        expect(invoice.adjustments).toHaveLength(0);
      }
    }

    const rerun = await reconcileAllInvoices(prisma);
    expect(rerun.updatedMutable).toBe(0);
    expect(rerun.adjustedIssued).toBe(0);
    expect(rerun.unchanged).toBe(orders.length);
  });
});
