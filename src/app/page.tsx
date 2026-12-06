import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Inbox,
  Layers,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { sumBy } from "@/lib/utils";
import { calculateOrderApiTotals } from "@/services/orderPricingService";
import { formatCents, formatDateTime } from "@/lib/formatters/currency";
import { StatusBadge } from "@/components/StatusBadge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function OrdersOverviewPage() {
  const orders = await prisma.order.findMany({
    include: {
      items: {
        include: { product: true },
        orderBy: { id: "asc" },
      },
      invoice: true,
    },
    orderBy: { id: "asc" },
  });

  const enrichedOrders = orders.map((order) => ({
    ...order,
    apiTotals: calculateOrderApiTotals(
      order.items,
      order.discountPercent,
      order.taxRatePercent
    ),
    totalUnits: sumBy(order.items, (item) => item.quantity),
  }));

  const issuedCount = enrichedOrders.filter(
    (o) => o.status === "ISSUED"
  ).length;
  const pendingCount = enrichedOrders.filter(
    (o) => o.status === "PENDING"
  ).length;
  const draftCount = enrichedOrders.filter((o) => o.status === "DRAFT").length;

  const summaryItems = [
    {
      label: "Total Orders",
      value: enrichedOrders.length,
      icon: Layers,
      iconClass: "text-muted-foreground",
    },
    {
      label: "Issued",
      value: issuedCount,
      icon: CheckCircle2,
      iconClass: "text-emerald-600",
    },
    {
      label: "Pending",
      value: pendingCount,
      icon: Clock,
      iconClass: "text-amber-600",
    },
    {
      label: "Draft",
      value: draftCount,
      icon: FileText,
      iconClass: "text-slate-500",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Orders &amp; Billing Ledger
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Monitor storefront orders, pricing calculations, webhook outputs, and
          stored invoices.
        </p>
      </div>

      <Card className="overflow-hidden py-0">
        <div className="grid grid-cols-2 divide-y sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {summaryItems.map((metric, idx) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.label}
                className={`flex items-center justify-between px-5 py-4 ${
                  idx % 2 === 1 ? "border-l sm:border-l-0" : ""
                }`}
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {metric.label}
                  </p>
                  <p className="font-mono text-2xl font-semibold tracking-tight">
                    {metric.value}
                  </p>
                </div>
                <Icon
                  aria-hidden="true"
                  className={`size-4 shrink-0 ${metric.iconClass}`}
                />
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="gap-4 py-5">
        <CardHeader className="gap-1">
          <CardTitle className="text-base">Order Directory</CardTitle>
          <CardDescription>
            Select any order to inspect storefront cart totals, API webhook
            payloads, and stored invoice figures.
          </CardDescription>
        </CardHeader>

        {enrichedOrders.length === 0 ? (
          <CardContent className="py-10">
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-muted/25 px-6 py-10 text-center">
              <Inbox className="mb-3 size-8 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">
                No orders in the ledger yet
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                Run <code className="rounded bg-muted px-1 py-0.5 font-mono">npm run db:seed</code> or submit an order via{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono">POST /api/orders</code> to populate records.
              </p>
            </div>
          </CardContent>
        ) : (
          <CardContent className="px-0">
            <div className="divide-y md:hidden">
              {enrichedOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-muted/35"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/orders/${order.id}`}
                          className="font-mono text-sm font-semibold text-foreground hover:underline"
                        >
                          {order.id}
                        </Link>
                        <StatusBadge status={order.status} />
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {order.customerEmail}
                      </p>
                    </div>
                    <Link
                      href={`/orders/${order.id}`}
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                    >
                      Inspect
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-3 gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Items</p>
                      <p className="font-mono font-medium">
                        {order.items.length}L · {order.totalUnits}q
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">API Total</p>
                      <p className="font-mono font-medium">
                        {formatCents(order.apiTotals.totalCents)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-muted-foreground">Invoice</p>
                      <p className="font-mono font-medium">
                        {order.invoice
                          ? formatCents(order.invoice.totalCents)
                          : "—"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Order ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Disc / Tax</TableHead>
                    <TableHead className="text-right">API Total</TableHead>
                    <TableHead className="text-right">Invoice Total</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {enrichedOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono font-semibold">
                        <Link
                          href={`/orders/${order.id}`}
                          className="hover:underline"
                        >
                          {order.id}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {order.customerEmail}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={order.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {order.items.length}{" "}
                        {order.items.length === 1 ? "line" : "lines"} (
                        {order.totalUnits} qty)
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {order.discountPercent}% / {order.taxRatePercent}%
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {formatCents(order.apiTotals.totalCents)}
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {order.invoice
                          ? formatCents(order.invoice.totalCents)
                          : "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTime(order.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={`/orders/${order.id}`}
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })}
                        >
                          Inspect
                          <ArrowRight className="size-3.5" />
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
