import { formatCents } from "@/lib/formatters/currency";
import { calculateCanonicalTotals } from "@/lib/pricing/canonicalPricing";

export interface CartLineItem {
  unitPriceCents: number;
  quantity: number;
}

export interface CartDisplaySummary {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
  subtotalFormatted: string;
  discountFormatted: string;
  taxFormatted: string;
  totalFormatted: string;
}

export function calculateCartDisplay(
  items: CartLineItem[],
  discountPercent: number,
  taxRatePercent: number
): CartDisplaySummary {
  const totals = calculateCanonicalTotals(items, discountPercent, taxRatePercent);

  return {
    ...totals,
    subtotalFormatted: formatCents(totals.subtotalCents),
    discountFormatted: formatCents(totals.discountCents),
    taxFormatted: formatCents(totals.taxCents),
    totalFormatted: formatCents(totals.totalCents),
  };
}
