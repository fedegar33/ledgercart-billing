import { describe, expect, it } from "vitest";
import { calculateOrderApiTotals } from "@/services/orderPricingService";

describe("calculateOrderApiTotals", () => {
  it("calculates subtotal, discount, tax, and total for single-line order", () => {
    const result = calculateOrderApiTotals(
      [{ unitPriceCents: 1000, quantity: 2 }],
      10,
      10
    );

    expect(result).toEqual({
      subtotalCents: 2000,
      discountCents: 200,
      taxCents: 180,
      totalCents: 1980,
    });
  });

  it("calculates totals for multi-line order with zero discount", () => {
    const result = calculateOrderApiTotals(
      [
        { unitPriceCents: 5000, quantity: 1 },
        { unitPriceCents: 3000, quantity: 1 },
      ],
      0,
      8
    );

    expect(result).toEqual({
      subtotalCents: 8000,
      discountCents: 0,
      taxCents: 640,
      totalCents: 8640,
    });
  });

  it("calculates totals for bulk quantity order with percentage discount and tax", () => {
    const result = calculateOrderApiTotals(
      [{ unitPriceCents: 2500, quantity: 4 }],
      20,
      5
    );

    expect(result).toEqual({
      subtotalCents: 10000,
      discountCents: 2000,
      taxCents: 400,
      totalCents: 8400,
    });
  });
});
