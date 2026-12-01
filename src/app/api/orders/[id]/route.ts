import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateOrderApiTotals } from "@/services/orderPricing";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;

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
      return NextResponse.json(
        { error: `Order not found: ${id}` },
        { status: 404 },
      );
    }

    const totals = calculateOrderApiTotals(
      order.items,
      order.discountPercent,
      order.taxRatePercent,
    );
    const webhook = buildOrderWebhookPayload(order, totals);

    return NextResponse.json({
      order: {
        id: order.id,
        customerEmail: order.customerEmail,
        status: order.status,
        discountPercent: order.discountPercent,
        taxRatePercent: order.taxRatePercent,
        createdAt: order.createdAt,
      },
      items: order.items,
      totals,
      webhook,
      invoice: order.invoice,
    });
  } catch (error) {
    console.error("Failed to fetch order detail:", error);
    return NextResponse.json(
      { error: "Failed to fetch order detail" },
      { status: 500 },
    );
  }
}
