import { PrismaClient } from "@prisma/client";
import { buildInvoiceAmounts } from "../src/services/invoiceService";

const prisma = new PrismaClient();

const PRODUCTS = [
  { sku: "LC-1001", name: "Thermal Receipt Paper Roll (5-Pack)", unitPriceCents: 1000 },
  { sku: "LC-1002", name: "USB-C 2D Barcode Scanner", unitPriceCents: 5000 },
  { sku: "LC-1003", name: "Desktop Thermal Label Dispenser", unitPriceCents: 3000 },
  { sku: "LC-1004", name: "NFC Tap-to-Pay Counter Stand", unitPriceCents: 2500 },

  { sku: "LC-2001", name: "Direct Thermal Shipping Labels (4x6)", unitPriceCents: 499 },
  { sku: "LC-2002", name: "Kraft Cushion Mailer Pack (25ct)", unitPriceCents: 499 },
  { sku: "LC-2003", name: "Tamper-Evident Security Packing Tape", unitPriceCents: 499 },

  { sku: "LC-2004", name: "Thermal Printhead Cleaning Swabs", unitPriceCents: 333 },
  { sku: "LC-2005", name: "Label Ribbon Core Adapter Set", unitPriceCents: 333 },
  { sku: "LC-2006", name: "Anti-Static Component Pouches", unitPriceCents: 333 },

  { sku: "LC-3001", name: "Compact POS Cash Drawer Insert", unitPriceCents: 1999 },
  { sku: "LC-3002", name: "Countertop Acrylic Signage Frame", unitPriceCents: 749 },

  { sku: "LC-4001", name: "Heavy-Duty Nylon Cable Tie", unitPriceCents: 33 },
  { sku: "LC-4002", name: "Shelf Bin Divider Clip", unitPriceCents: 33 },
  { sku: "LC-4003", name: "Adhesive Packing List Sleeve", unitPriceCents: 33 },

  { sku: "LC-5001", name: "Braided USB-C Power Cable (2m)", unitPriceCents: 999 },
  { sku: "LC-5002", name: "Silicone Terminal Protective Sleeve", unitPriceCents: 999 },
  { sku: "LC-5003", name: "Magnetic Order Ticket Rail", unitPriceCents: 999 },
  { sku: "LC-5004", name: "Ergonomic Register Keypad Pad", unitPriceCents: 999 },
] as const;

interface SeedOrderDefinition {
  id: string;
  invoiceNumber: string;
  customerEmail: string;
  status: "DRAFT" | "PENDING" | "ISSUED";
  discountPercent: number;
  taxRatePercent: number;
  createdAt: Date;
  issuedAt: Date | null;
  items: Array<{ sku: string; quantity: number }>;
}

const ORDERS: SeedOrderDefinition[] = [
  {
    id: "ORD-1001",
    invoiceNumber: "INV-1001",
    customerEmail: "ap@northwindsupply.com",
    status: "ISSUED",
    discountPercent: 10,
    taxRatePercent: 10,
    createdAt: new Date("2026-11-10T14:15:00.000Z"),
    issuedAt: new Date("2026-11-10T15:00:00.000Z"),
    items: [{ sku: "LC-1001", quantity: 2 }],
  },
  {
    id: "ORD-1002",
    invoiceNumber: "INV-1002",
    customerEmail: "procurement@harborretail.io",
    status: "PENDING",
    discountPercent: 0,
    taxRatePercent: 8,
    createdAt: new Date("2026-11-12T09:40:00.000Z"),
    issuedAt: null,
    items: [
      { sku: "LC-1002", quantity: 1 },
      { sku: "LC-1003", quantity: 1 },
    ],
  },
  {
    id: "ORD-1003",
    invoiceNumber: "INV-1003",
    customerEmail: "billing@meridianmarket.co",
    status: "DRAFT",
    discountPercent: 20,
    taxRatePercent: 5,
    createdAt: new Date("2026-11-14T17:20:00.000Z"),
    issuedAt: null,
    items: [{ sku: "LC-1004", quantity: 4 }],
  },
  {
    id: "ORD-1004",
    invoiceNumber: "INV-1004",
    customerEmail: "finance@cedarlogistics.com",
    status: "ISSUED",
    discountPercent: 15,
    taxRatePercent: 10,
    createdAt: new Date("2026-11-16T11:05:00.000Z"),
    issuedAt: new Date("2026-11-16T12:30:00.000Z"),
    items: [
      { sku: "LC-2001", quantity: 1 },
      { sku: "LC-2002", quantity: 1 },
      { sku: "LC-2003", quantity: 1 },
    ],
  },
  {
    id: "ORD-1005",
    invoiceNumber: "INV-1005",
    customerEmail: "ops@pinecrestgoods.com",
    status: "ISSUED",
    discountPercent: 15,
    taxRatePercent: 8.25,
    createdAt: new Date("2026-11-18T16:45:00.000Z"),
    issuedAt: new Date("2026-11-18T18:10:00.000Z"),
    items: [
      { sku: "LC-2004", quantity: 1 },
      { sku: "LC-2005", quantity: 1 },
      { sku: "LC-2006", quantity: 1 },
    ],
  },
  {
    id: "ORD-1006",
    invoiceNumber: "INV-1006",
    customerEmail: "accounts@vervecoffee.com",
    status: "PENDING",
    discountPercent: 12.5,
    taxRatePercent: 7.5,
    createdAt: new Date("2026-11-20T13:10:00.000Z"),
    issuedAt: null,
    items: [
      { sku: "LC-3001", quantity: 1 },
      { sku: "LC-3002", quantity: 2 },
    ],
  },
  {
    id: "ORD-1007",
    invoiceNumber: "INV-1007",
    customerEmail: "warehouse@ridgewayparts.net",
    status: "DRAFT",
    discountPercent: 15,
    taxRatePercent: 8.5,
    createdAt: new Date("2026-11-22T08:50:00.000Z"),
    issuedAt: null,
    items: [
      { sku: "LC-4001", quantity: 3 },
      { sku: "LC-4002", quantity: 3 },
      { sku: "LC-4003", quantity: 3 },
    ],
  },
  {
    id: "ORD-1008",
    invoiceNumber: "INV-1008",
    customerEmail: "ap@summitgrocer.org",
    status: "ISSUED",
    discountPercent: 7,
    taxRatePercent: 9,
    createdAt: new Date("2026-11-25T10:30:00.000Z"),
    issuedAt: new Date("2026-11-25T11:15:00.000Z"),
    items: [
      { sku: "LC-5001", quantity: 1 },
      { sku: "LC-5002", quantity: 1 },
      { sku: "LC-5003", quantity: 1 },
      { sku: "LC-5004", quantity: 1 },
    ],
  },
];

async function main() {
  await prisma.invoice.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();

  const productBySku = new Map<string, { id: string; unitPriceCents: number }>();

  for (const productData of PRODUCTS) {
    const product = await prisma.product.create({
      data: productData,
    });
    productBySku.set(product.sku, {
      id: product.id,
      unitPriceCents: product.unitPriceCents,
    });
  }

  for (const orderDef of ORDERS) {
    const resolvedItems = orderDef.items.map((item) => {
      const product = productBySku.get(item.sku);
      if (!product) {
        throw new Error(`Missing product for SKU: ${item.sku}`);
      }
      return {
        productId: product.id,
        quantity: item.quantity,
        unitPriceCents: product.unitPriceCents,
      };
    });

    const invoiceAmounts = buildInvoiceAmounts(
      resolvedItems,
      orderDef.discountPercent,
      orderDef.taxRatePercent
    );

    await prisma.order.create({
      data: {
        id: orderDef.id,
        customerEmail: orderDef.customerEmail,
        status: orderDef.status,
        discountPercent: orderDef.discountPercent,
        taxRatePercent: orderDef.taxRatePercent,
        createdAt: orderDef.createdAt,
        items: {
          create: resolvedItems,
        },
        invoice: {
          create: {
            invoiceNumber: orderDef.invoiceNumber,
            status: orderDef.status,
            subtotalCents: invoiceAmounts.subtotalCents,
            discountCents: invoiceAmounts.discountCents,
            taxCents: invoiceAmounts.taxCents,
            totalCents: invoiceAmounts.totalCents,
            issuedAt: orderDef.issuedAt,
          },
        },
      },
    });
  }

  console.log(`Seeded ${PRODUCTS.length} products and ${ORDERS.length} orders.`);
}

main()
  .catch((error) => {
    console.error("Database seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
