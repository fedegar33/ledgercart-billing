import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  FileSpreadsheet,
  Mail,
  Percent,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { calculateOrderApiTotals } from "@/services/orderPricing";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";
import { formatCents, formatDateTime } from "@/lib/formatters/currency";
import { CartSummary } from "@/components/CartSummary";
import { OrderApiPreview } from "@/components/OrderApiPreview";
import { StatusBadge } from "@/components/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          product: true,
        },
        orderBy: { id: "asc" },
      },
      invoice: {
        include: {
          adjustments: true,
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  const apiTotals = calculateOrderApiTotals(
    order.items,
    order.discountPercent,
    order.taxRatePercent
  );
  const webhookPayload = buildOrderWebhookPayload(order, apiTotals);

  const cartItems = order.items.map((item) => ({
    unitPriceCents: item.unitPriceCents,
    quantity: item.quantity,
  }));

  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const rawItemsSubtotalCents = order.items.reduce(
    (sum, item) => sum + item.unitPriceCents * item.quantity,
    0
  );

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-medium transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Orders
          </Link>
          <ChevronRight aria-hidden="true" className="size-3.5" />
          <span className="font-mono font-medium text-foreground">
            {order.id}
          </span>
        </nav>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-2xl font-semibold tracking-tight">
                {order.id}
              </h1>
              <StatusBadge status={order.status} />
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="size-3.5 shrink-0" />
                <span className="break-all">{order.customerEmail}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5 shrink-0" />
                {formatDateTime(order.createdAt)}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                <Percent className="size-3.5 shrink-0" />
                Discount {order.discountPercent}% · Tax {order.taxRatePercent}%
              </span>
            </div>
          </div>

          <Link
            href="/"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "w-fit",
            })}
          >
            <ArrowLeft className="size-3.5" />
            All Orders
          </Link>
        </div>
      </div>

      <Card className="gap-4 py-5">
        <CardHeader className="gap-1">
          <CardTitle className="text-base">Line Items</CardTitle>
          <CardDescription>
            Products included in this order with captured unit pricing
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <div className="divide-y sm:hidden">
            {order.items.map((item) => (
              <div key={item.id} className="space-y-1.5 px-6 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-snug text-foreground">
                      {item.product.name}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {item.product.sku}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-semibold">
                    {formatCents(item.unitPriceCents * item.quantity)}
                  </span>
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  {formatCents(item.unitPriceCents)} × {item.quantity}
                </p>
              </div>
            ))}
            <div className="flex items-center justify-between bg-muted/35 px-6 py-3 text-xs font-medium">
              <span className="text-muted-foreground">
                {order.items.length}{" "}
                {order.items.length === 1 ? "line" : "lines"} · {totalUnits}{" "}
                {totalUnits === 1 ? "unit" : "units"}
              </span>
              <span className="font-mono font-semibold text-foreground">
                {formatCents(rawItemsSubtotalCents)}
              </span>
            </div>
          </div>

          <div className="hidden sm:block">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>SKU</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Unit Price</TableHead>
                  <TableHead className="text-right">Quantity</TableHead>
                  <TableHead className="text-right">Line Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {item.product.sku}
                    </TableCell>
                    <TableCell className="font-medium whitespace-normal">
                      {item.product.name}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {formatCents(item.unitPriceCents)}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {item.quantity}
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium">
                      {formatCents(item.unitPriceCents * item.quantity)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={3}
                    className="text-xs text-muted-foreground"
                  >
                    {order.items.length}{" "}
                    {order.items.length === 1 ? "line item" : "line items"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {totalUnits}
                  </TableCell>
                  <TableCell className="text-right font-mono font-semibold">
                    {formatCents(rawItemsSubtotalCents)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 min-[1000px]:grid-cols-3 min-[1000px]:gap-5">
        <CartSummary
          items={cartItems}
          discountPercent={order.discountPercent}
          taxRatePercent={order.taxRatePercent}
        />

        <OrderApiPreview
          orderId={order.id}
          initialTotals={apiTotals}
          initialWebhook={webhookPayload}
        />

        <Card className="flex flex-col gap-5 py-5">
          <CardHeader className="gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base whitespace-nowrap">
                <FileSpreadsheet className="size-4 shrink-0 text-muted-foreground" />
                Stored Invoice
              </CardTitle>
              {order.invoice ? (
                <StatusBadge status={order.invoice.status} />
              ) : null}
            </div>
            <CardDescription className="truncate">
              Billing ledger record
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-1 flex-col gap-4">
            {order.invoice ? (
              <>
                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-mono font-medium">
                      {formatCents(order.invoice.subtotalCents)}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        ({order.invoice.subtotalCents}c)
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">Discount</span>
                    <span className="font-mono font-medium text-emerald-700">
                      -{formatCents(order.invoice.discountCents)}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        ({order.invoice.discountCents}c)
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-muted-foreground">Tax</span>
                    <span className="font-mono font-medium">
                      {formatCents(order.invoice.taxCents)}{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        ({order.invoice.taxCents}c)
                      </span>
                    </span>
                  </div>
                </div>

                <Separator />

                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <span className="text-sm font-semibold">Invoice Total</span>
                    <p className="font-mono text-xs text-muted-foreground">
                      Ledger amount: {order.invoice.totalCents} cents
                    </p>
                  </div>
                  <span className="font-mono text-2xl font-semibold tracking-tight">
                    {formatCents(order.invoice.totalCents)}
                  </span>
                </div>

                {order.invoice.adjustments.length > 0 ? (() => {
                  const adjTotal = order.invoice.adjustments.reduce((s, a) => s + a.amountCents, 0);
                  const netTotal = order.invoice.totalCents + adjTotal;
                  return (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs">
                      <div className="flex items-center justify-between font-medium text-emerald-900">
                        <span>Reconciliation Adjustment</span>
                        <span className="font-mono">
                          {adjTotal > 0 ? "+" : ""}{formatCents(adjTotal)} ({adjTotal}c)
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between font-mono text-emerald-950">
                        <span>Reconciled Net Total</span>
                        <span className="font-semibold">{formatCents(netTotal)} ({netTotal}c)</span>
                      </div>
                    </div>
                  );
                })() : null}

                <div className="rounded-lg border bg-muted/35 p-3 text-xs">
                  <p className="mb-2 font-medium text-muted-foreground">
                    Invoice Metadata
                  </p>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Invoice #</span>
                      <span className="font-mono font-medium text-foreground">
                        {order.invoice.invoiceNumber}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">Issued At</span>
                      <span className="font-mono text-foreground">
                        {formatDateTime(order.invoice.issuedAt)}
                      </span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-dashed bg-muted/25 px-4 py-6 text-center text-sm text-muted-foreground">
                No invoice record has been persisted for this order.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
