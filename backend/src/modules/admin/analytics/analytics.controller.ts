import type { FastifyReply, FastifyRequest } from "fastify";
import { TOP_SERVICES_LIMIT, CHART_DATA_LIMIT } from "../../../config/constants.js";

export async function getAnalyticsController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const prisma = request.server.prisma;

  const [revenueResult, topServices, totalColdCalls, successfulColdCalls, allOrders] =
    await prisma.$transaction([
      prisma.order.aggregate({
        where: { status: "COMPLETED" },
        _sum: { quotedPrice: true },
        _count: { id: true },
      }),
      prisma.order.groupBy({
        by: ["serviceSlug", "serviceTitle"],
        _count: { id: true },
        _sum: { quotedPrice: true },
        orderBy: { _count: { id: "desc" } },
        take: TOP_SERVICES_LIMIT,
      }),
      prisma.coldCall.count(),
      prisma.coldCall.count({ where: { status: "SUCCESSFUL" } }),
      prisma.order.findMany({
        select: {
          id: true,
          status: true,
          serviceSlug: true,
          serviceTitle: true,
          quotedPrice: true,
          propertyType: true,
          source: true,
          sourceDetail: true,
          cancelReason: true,
          reviewRating: true,
          reviewComment: true,
          customerName: true,
          customerPhone: true,
          cleaningStartedAt: true,
          cleaningFinishedAt: true,
          workers: {
            select: {
              worker: {
                select: { id: true, name: true },
              },
            },
          },
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: CHART_DATA_LIMIT,
      }),
    ]);

  const totalRevenue = (revenueResult._sum as { quotedPrice: { toString(): string } | null })?.quotedPrice?.toString() ?? "0";
  const completedOrders = (revenueResult._count as { id: number })?.id ?? 0;
  const conversionRate =
    totalColdCalls > 0
      ? Number(((successfulColdCalls / totalColdCalls) * 100).toFixed(1))
      : 0;

  // Monthly revenue (completed orders only)
  const monthlyRevenue: Record<string, number> = {};
  // Monthly order count
  const monthlyOrders: Record<string, number> = {};
  // UTM source distribution
  const utmSources: Record<string, number> = {};
  // Service distribution
  const serviceDistribution: Record<string, number> = {};

  for (const order of allOrders) {
    const monthKey = new Date(order.createdAt).toLocaleDateString("ru-RU", { month: "short", year: "numeric" });

    // Monthly orders (all statuses)
    monthlyOrders[monthKey] = (monthlyOrders[monthKey] || 0) + 1;

    // Monthly revenue (completed only)
    if (order.status === "COMPLETED" && order.quotedPrice) {
      const price = Number(order.quotedPrice.toString());
      monthlyRevenue[monthKey] = (monthlyRevenue[monthKey] || 0) + price;
    }

    // Source distribution
    const source = order.source || "UNKNOWN";
    utmSources[source] = (utmSources[source] || 0) + 1;

    // Service distribution
    const svcName = order.serviceTitle || order.serviceSlug;
    serviceDistribution[svcName] = (serviceDistribution[svcName] || 0) + 1;
  }

  return reply.code(200).send({
    revenue: {
      total: totalRevenue,
      completedOrders,
    },
    topServices: topServices.map((s) => ({
      slug: s.serviceSlug,
      title: s.serviceTitle,
      orderCount: (s._count as { id: number })?.id ?? 0,
      revenue: (s._sum as { quotedPrice: { toString(): string } | null })?.quotedPrice?.toString() ?? "0",
    })),
    leadConversion: {
      total: totalColdCalls,
      successful: successfulColdCalls,
      rate: conversionRate,
    },
    charts: {
      monthlyRevenue,
      monthlyOrders,
      utmSources,
      serviceDistribution,
    },
    orders: allOrders.map((o) => ({
      ...o,
      workers: o.workers.map((ow) => ({ id: ow.worker.id, name: ow.worker.name })),
    })),
  });
}
