"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, RefreshCw, Webhook } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCents } from "@/lib/formatters/currency";
import type { OrderApiTotals } from "@/services/orderPricingService";
import type { OrderWebhookPayload } from "@/webhooks/orderWebhook";

interface OrderApiPreviewProps {
  orderId: string;
  initialTotals: OrderApiTotals;
  initialWebhook: OrderWebhookPayload;
}

interface OrderApiResponse {
  totals: OrderApiTotals;
  webhook: OrderWebhookPayload;
}

export function OrderApiPreview({
  orderId,
  initialTotals,
  initialWebhook,
}: OrderApiPreviewProps) {
  const [totals, setTotals] = useState<OrderApiTotals>(initialTotals);
  const [webhook, setWebhook] = useState<OrderWebhookPayload>(initialWebhook);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadOrderApi = useCallback(
    async (signal?: AbortSignal) => {
      setIsRefreshing(true);
      setFetchError(null);
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
          signal,
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = (await res.json()) as OrderApiResponse;
        if (data?.totals && data?.webhook) {
          setTotals(data.totals);
          setWebhook(data.webhook);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setFetchError(
          "Could not refresh live API response. Showing last loaded totals."
        );
      } finally {
        if (!signal?.aborted) {
          setIsRefreshing(false);
        }
      }
    },
    [orderId]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadOrderApi(controller.signal);
    return () => {
      controller.abort();
    };
  }, [loadOrderApi]);

  const handleCopyPayload = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(webhook, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Card className="flex flex-col gap-5 py-5">
      <CardHeader className="gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base whitespace-nowrap">
            <Webhook className="size-4 shrink-0 text-muted-foreground" />
            Order API &amp; Webhook
          </CardTitle>
          <Badge variant="outline" className="font-mono text-[11px]">
            API
          </Badge>
        </div>
        <CardDescription className="truncate font-mono text-xs leading-5">
          GET /api/orders/{orderId}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-mono font-medium">
              {formatCents(totals.subtotalCents)}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                ({totals.subtotalCents}c)
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Discount</span>
            <span className="font-mono font-medium text-emerald-700">
              -{formatCents(totals.discountCents)}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                ({totals.discountCents}c)
              </span>
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-muted-foreground">Tax</span>
            <span className="font-mono font-medium">
              {formatCents(totals.taxCents)}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                ({totals.taxCents}c)
              </span>
            </span>
          </div>
        </div>

        <Separator />

        <div className="flex items-baseline justify-between gap-4">
          <div>
            <span className="text-sm font-semibold">API Total</span>
            <p className="font-mono text-xs text-muted-foreground">
              totalCents: {totals.totalCents}
            </p>
          </div>
          <span className="font-mono text-2xl font-semibold tracking-tight">
            {formatCents(totals.totalCents)}
          </span>
        </div>

        {fetchError ? (
          <div
            role="alert"
            className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          >
            {fetchError}
          </div>
        ) : null}

        <div className="rounded-lg border bg-muted/35 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground">
              Webhook Payload (JSON)
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="xs"
                onClick={() => void loadOrderApi()}
                disabled={isRefreshing}
                aria-label="Refresh API payload"
                className="h-6 px-1.5 text-muted-foreground hover:text-foreground"
              >
                <RefreshCw
                  className={isRefreshing ? "size-3 animate-spin" : "size-3"}
                />
                <span className="sr-only sm:not-sr-only">Refresh</span>
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => void handleCopyPayload()}
                aria-label="Copy webhook JSON payload"
                className="h-6 px-1.5 text-muted-foreground hover:text-foreground"
              >
                {copied ? (
                  <Check className="size-3 text-emerald-700" />
                ) : (
                  <Copy className="size-3" />
                )}
                <span>{copied ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>
          <pre className="overflow-x-auto font-mono text-xs leading-5 text-foreground">
            {JSON.stringify(webhook, null, 2)}
          </pre>
        </div>
      </CardContent>
    </Card>
  );
}
