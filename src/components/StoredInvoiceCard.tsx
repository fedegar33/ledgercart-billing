import { FileSpreadsheet } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCents, formatDateTime } from "@/lib/formatters/currency";
import { sumBy } from "@/lib/utils";

export interface StoredInvoice {
  invoiceNumber: string;
  status: string;
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  totalCents: number;
  issuedAt: Date | string | null;
  adjustments?: { amountCents: number }[];
}

export function StoredInvoiceCard({
  invoice,
}: {
  invoice: StoredInvoice | null;
}) {
  const adjustments = invoice?.adjustments ?? [];
  const adjTotal = sumBy(adjustments, (a) => a.amountCents);

  return (
    <Card className="flex flex-col gap-5 py-5">
      <CardHeader className="gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base whitespace-nowrap">
            <FileSpreadsheet className="size-4 shrink-0 text-muted-foreground" />
            Stored Invoice
          </CardTitle>
          {invoice ? <StatusBadge status={invoice.status} /> : null}
        </div>
        <CardDescription className="truncate">
          Billing ledger record
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        {invoice ? (
          <>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-mono font-medium">
                  {formatCents(invoice.subtotalCents)}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({invoice.subtotalCents}c)
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Discount</span>
                <span className="font-mono font-medium text-emerald-700">
                  -{formatCents(invoice.discountCents)}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({invoice.discountCents}c)
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-muted-foreground">Tax</span>
                <span className="font-mono font-medium">
                  {formatCents(invoice.taxCents)}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    ({invoice.taxCents}c)
                  </span>
                </span>
              </div>
            </div>

            <Separator />

            <div className="flex items-baseline justify-between gap-4">
              <div>
                <span className="text-sm font-semibold">Invoice Total</span>
                <p className="font-mono text-xs text-muted-foreground">
                  Ledger amount: {invoice.totalCents} cents
                </p>
              </div>
              <span className="font-mono text-2xl font-semibold tracking-tight">
                {formatCents(invoice.totalCents)}
              </span>
            </div>

            {adjustments.length > 0 && (
              <Alert variant="success">
                <AlertTitle>
                  Reconciliation Adjustment: {adjTotal > 0 ? "+" : ""}
                  {formatCents(adjTotal)} ({adjTotal}c)
                </AlertTitle>
                <AlertDescription>
                  Reconciled Net Total:{" "}
                  {formatCents(invoice.totalCents + adjTotal)} (
                  {invoice.totalCents + adjTotal}c)
                </AlertDescription>
              </Alert>
            )}

            <div className="rounded-lg border bg-muted/35 p-3 text-xs">
              <p className="mb-2 font-medium text-muted-foreground">
                Invoice Metadata
              </p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Invoice #</span>
                  <span className="font-mono font-medium text-foreground">
                    {invoice.invoiceNumber}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Issued At</span>
                  <span className="font-mono text-foreground">
                    {formatDateTime(invoice.issuedAt)}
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
  );
}
