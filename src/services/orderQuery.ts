import { prisma } from "@/lib/prisma";

const orderInclude = {
  items: {
    include: { product: true },
    orderBy: { id: "asc" as const },
  },
  invoice: {
    include: {
      adjustments: true,
    },
  },
};

export function getAllOrders() {
  return prisma.order.findMany({
    include: orderInclude,
    orderBy: { id: "asc" },
  });
}

export function getOrderDetail(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: orderInclude,
  });
}
