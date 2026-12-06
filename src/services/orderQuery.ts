import { prisma } from "@/lib/prisma";

export function getOrderDetail(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      items: {
        include: { product: true },
        orderBy: { id: "asc" },
      },
      invoice: { include: { adjustments: true } },
    },
  });
}
