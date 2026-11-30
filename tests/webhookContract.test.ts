import { describe, expect, it } from "vitest";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";

describe("buildOrderWebhookPayload", () => {
  it("serializes required webhook contract fields with integer cents", () => {
    const timestamp = new Date("2026-11-20T12:00:00.000Z");
    const payload = buildOrderWebhookPayload(
      { id: "ORD-1001", status: "ISSUED" },
      {
        subtotalCents: 2000,
        discountCents: 200,
        taxCents: 180,
        totalCents: 1980,
      },
      timestamp
    );

    expect(Object.keys(payload).sort()).toEqual([
      "currency",
      "discountCents",
      "event",
      "orderId",
      "status",
      "subtotalCents",
      "taxCents",
      "timestamp",
      "totalCents",
    ]);

    expect(payload.event).toBe("order.calculated");
    expect(payload.orderId).toBe("ORD-1001");
    expect(payload.status).toBe("ISSUED");
    expect(payload.currency).toBe("USD");
    expect(payload.timestamp).toBe("2026-11-20T12:00:00.000Z");

    expect(Number.isInteger(payload.subtotalCents)).toBe(true);
    expect(Number.isInteger(payload.discountCents)).toBe(true);
    expect(Number.isInteger(payload.taxCents)).toBe(true);
    expect(Number.isInteger(payload.totalCents)).toBe(true);

    expect(payload.subtotalCents).toBe(2000);
    expect(payload.discountCents).toBe(200);
    expect(payload.taxCents).toBe(180);
    expect(payload.totalCents).toBe(1980);
  });

  it("rejects non-integer cent totals", () => {
    expect(() =>
      buildOrderWebhookPayload(
        { id: "ORD-1009", status: "DRAFT" },
        {
          subtotalCents: 1000,
          discountCents: 100,
          taxCents: 45.5,
          totalCents: 945.5,
        }
      )
    ).toThrow(RangeError);
  });
});
