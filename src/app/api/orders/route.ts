import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateOrderApiTotals } from "@/services/orderPricingService";
import { createInvoiceForOrder } from "@/services/invoiceService";
import { buildOrderWebhookPayload } from "@/webhooks/orderWebhook";

const ALLOWED_STATUSES = new Set(["DRAFT", "PENDING", "ISSUED"]);

interface CreateOrderItemInput {
  productId: string;
  quantity: number;
}

interface CreateOrderBody {
  id?: string;
  customerEmail?: string;
  status?: string;
  discountPercent?: number;
  taxRatePercent?: number;
  items?: CreateOrderItemInput[];
}

async function generateNextOrderId(): Promise<string> {
  const existingOrders = await prisma.order.findMany({
    select: { id: true },
  });

  let maxNum = 0;
  for (const order of existingOrders) {
    const match = /^A(\d+)$/.exec(order.id);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNum) {
        maxNum = parsed;
      }
    }
  }

  return `A${String(maxNum + 1).padStart(2, "0")}`;
}

export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      include: {
        items: {
          include: {
            product: true,
          },
          orderBy: { id: "asc" },
        },
        invoice: true,
      },
      orderBy: { id: "asc" },
    });

    const payload = orders.map((order) => {
      const totals = calculateOrderApiTotals(
        order.items,
        order.discountPercent,
        order.taxRatePercent
      );

      return {
        ...order,
        totals,
      };
    });

    return NextResponse.json({ orders: payload });
  } catch (error) {
    console.error("Failed to fetch orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CreateOrderBody;

    if (!body.customerEmail || typeof body.customerEmail !== "string") {
      return NextResponse.json(
        { error: "customerEmail is required" },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "At least one order item is required" },
        { status: 400 }
      );
    }

    const status = (body.status ?? "DRAFT").toUpperCase();
    if (!ALLOWED_STATUSES.has(status)) {
      return NextResponse.json(
        { error: "Invalid order status. Expected DRAFT, PENDING, or ISSUED." },
        { status: 400 }
      );
    }

    const discountPercent = Number(body.discountPercent ?? 0);
    const taxRatePercent = Number(body.taxRatePercent ?? 0);

    if (
      !Number.isFinite(discountPercent) ||
      discountPercent < 0 ||
      discountPercent > 100
    ) {
      return NextResponse.json(
        { error: "discountPercent must be between 0 and 100" },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(taxRatePercent) ||
      taxRatePercent < 0 ||
      taxRatePercent > 100
    ) {
      return NextResponse.json(
        { error: "taxRatePercent must be between 0 and 100" },
        { status: 400 }
      );
    }

    for (const item of body.items) {
      if (
        !item.productId ||
        typeof item.productId !== "string" ||
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0
      ) {
        return NextResponse.json(
          { error: "Each item requires a valid productId and positive integer quantity" },
          { status: 400 }
        );
      }
    }

    const productIds = Array.from(new Set(body.items.map((i) => i.productId)));
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });
    const productById = new Map(products.map((p) => [p.id, p]));

    for (const item of body.items) {
      if (!productById.has(item.productId)) {
        return NextResponse.json(
          { error: `Unknown productId: ${item.productId}` },
          { status: 400 }
        );
      }
    }

    const orderId = body.id?.trim() || (await generateNextOrderId());

    const createdOrder = await prisma.order.create({
      data: {
        id: orderId,
        customerEmail: body.customerEmail.trim(),
        status,
        discountPercent,
        taxRatePercent,
        items: {
          create: body.items.map((item) => {
            const product = productById.get(item.productId)!;
            return {
              productId: product.id,
              quantity: item.quantity,
              unitPriceCents: product.unitPriceCents,
            };
          }),
        },
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    const totals = calculateOrderApiTotals(
      createdOrder.items,
      createdOrder.discountPercent,
      createdOrder.taxRatePercent
    );
    const invoice = await createInvoiceForOrder(createdOrder.id);
    const webhook = buildOrderWebhookPayload(createdOrder, totals);

    return NextResponse.json(
      {
        order: {
          ...createdOrder,
          invoice,
        },
        totals,
        invoice,
        webhook,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create order:", error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 }
    );
  }
}
