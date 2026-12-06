"use client";

import { ShoppingCart } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { sumBy } from "@/lib/utils";
import {
  calculateCartDisplay,
  type CartLineItem,
} from "@/lib/formatters/cartMath";

interface CartSummaryProps {
  items: CartLineItem[];
  discountPercent: number;
  taxRatePercent: number;
}

export function CartSummary({
  items,
  discountPercent,
  taxRatePercent,
}: CartSummaryProps) {
  const summary = calculateCartDisplay(items, discountPercent, taxRatePercent);
  const totalUnits = sumBy(items, (item) => item.quantity);

  return (
    <Card className="flex flex-col gap-5 py-5">
      <CardHeader className="gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base whitespace-nowrap">
            <ShoppingCart className="size-4 shrink-0 text-muted-foreground" />
            Cart UI Summary
          </CardTitle>
          <Badge variant="outline" className="font-mono text-[11px]">
            Client
          </Badge>
        </div>
        <CardDescription className="truncate">
          Storefront checkout display preview
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-mono font-medium">
              {summary.subtotalFormatted}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">
              Discount ({discountPercent}%)
            </span>
            <span className="font-mono font-medium text-emerald-700">
              -{summary.discountFormatted}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">
              Tax ({taxRatePercent}%)
            </span>
            <span className="font-mono font-medium">
              {summary.taxFormatted}
            </span>
          </div>
        </div>

        <Separator />

        <div className="flex items-baseline justify-between gap-4">
          <div>
            <span className="text-sm font-semibold">Cart Total</span>
            <p className="font-mono text-xs text-muted-foreground">
              USD display format
            </p>
          </div>
          <span className="font-mono text-2xl font-semibold tracking-tight">
            {summary.totalFormatted}
          </span>
        </div>

        <div className="rounded-lg border bg-muted/35 p-3 text-xs">
          <p className="mb-2 font-medium text-muted-foreground">
            Cart Context
          </p>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Line Items</span>
              <span className="font-mono font-medium text-foreground">
                {items.length} ({totalUnits}{" "}
                {totalUnits === 1 ? "unit" : "units"})
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Currency</span>
              <span className="font-mono font-medium text-foreground">USD</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
