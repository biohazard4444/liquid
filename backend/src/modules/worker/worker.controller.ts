import type { FastifyReply, FastifyRequest } from "fastify";
import type { Prisma, OrderStatus } from "@prisma/client";
import { auditLog } from "../../lib/audit.js";
import { sendPushToRole } from "../../lib/push.js";
import { parseAddons } from "../../lib/serializers.js";
import { workerOrderIdParamsSchema, updateWorkerOrderStatusSchema } from "./worker.schema.js";

const ORDER_INCLUDE = {
  service: { select: { id: true, slug: true, title: true } },
  workers: { include: { worker: { select: { id: true, name: true, phone: true } } } },
} satisfies Prisma.OrderInclude;

function serializeOrder(order: Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>, currentWorkerId?: string) {
  const myPayRecord = currentWorkerId
    ? (order as any).workers?.find((ow: any) => ow.workerId === currentWorkerId)
    : null;

  const orderPrice = Number(order.quotedPrice?.toString() ?? 0);
  let myPayAmount = 0;
  if (myPayRecord) {
    const payValue = Number(myPayRecord.payValue?.toString() ?? 0);
    myPayAmount = myPayRecord.payType === "percent"
      ? Math.round(orderPrice * payValue / 100)
      : payValue;
  }

  return {
    id: order.id,
    displayId: order.displayId,
    serviceSlug: order.serviceSlug,
    serviceTitle: order.serviceTitle,
    areaValue: order.areaValue,
    areaUnit: order.areaUnit,
    scheduledStart: order.scheduledStart.toISOString(),
    scheduledEnd: order.scheduledEnd?.toISOString() ?? null,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    addressLine1: order.addressLine1,
    addressLine2: order.addressLine2,
    city: order.city,
    status: order.status,
    callProcessStatus: order.callProcessStatus,
    quotedPrice: order.quotedPrice?.toString() ?? null,
    teamBudget: order.teamBudget?.toString() ?? null,
    currency: order.currency,
    addons: parseAddons(order.addons),
    comment: order.comment,
    managerNotes: order.managerNotes,
    myPayAmount: myPayAmount.toString(),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

// Get orders assigned to this worker
export async function getWorkerOrdersController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const userId = request.user?.sub;
  if (!userId) {
    return reply.code(401).send({ statusCode: 401, error: "Unauthorized" });
  }

  // Find worker by userId
  const worker = await request.server.prisma.worker.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!worker) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: "Профиль работника не найден для этого пользователя",
    });
  }

  const orders = await request.server.prisma.order.findMany({
    where: {
      workers: { some: { workerId: worker.id } },
    },
    include: ORDER_INCLUDE,
    orderBy: { scheduledStart: "asc" },
  });

  return reply.code(200).send({
    data: orders.map((o) => serializeOrder(o, worker.id)),
  });
}

// Worker changes order status
export async function updateWorkerOrderStatusController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const userId = request.user?.sub;
  if (!userId) {
    return reply.code(401).send({ statusCode: 401, error: "Unauthorized" });
  }

  const params = workerOrderIdParamsSchema.safeParse(request.params);
  const body = updateWorkerOrderStatusSchema.safeParse(request.body);

  if (!params.success || !body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные параметры",
    });
  }

  // Find worker by userId
  const worker = await request.server.prisma.worker.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!worker) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: "Профиль работника не найден",
    });
  }

  // Verify order is assigned to this worker
  const orderWorker = await request.server.prisma.orderWorker.findUnique({
    where: {
      orderId_workerId: {
        orderId: params.data.id,
        workerId: worker.id,
      },
    },
  });

  if (!orderWorker) {
    return reply.code(403).send({
      statusCode: 403,
      error: "Forbidden",
      message: "Этот заказ не назначен на вас",
    });
  }

  // Get current order status
  const order = await request.server.prisma.order.findUnique({
    where: { id: params.data.id },
    select: { id: true, status: true },
  });

  if (!order) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: "Заказ не найден",
    });
  }

  // Validate transition
  const allowed: Record<string, string[]> = {
    CONFIRMED: ["IN_PROGRESS"],
    IN_PROGRESS: ["COMPLETED"],
  };

  if (!allowed[order.status]?.includes(body.data.status)) {
    return reply.code(409).send({
      statusCode: 409,
      error: "Conflict",
      message: `Cannot transition from '${order.status}' to '${body.data.status}'`,
    });
  }

  const updated = await request.server.prisma.$transaction(async (tx) => {
    const ord = await tx.order.update({
      where: { id: params.data.id },
      data: { status: body.data.status as OrderStatus },
      include: ORDER_INCLUDE,
    });

    // Auto-create worker wage expenses when order is completed
    if (body.data.status === "COMPLETED") {
      const payRecords = await tx.orderWorker.findMany({
        where: { orderId: params.data.id },
      });
      const orderPrice = Number(ord.quotedPrice?.toString() ?? 0);
      for (const rec of payRecords) {
        const payVal = Number(rec.payValue?.toString() ?? 0);
        const amount = rec.payType === "percent"
          ? Math.round(orderPrice * payVal / 100)
          : payVal;
        if (amount > 0) {
          await tx.expense.create({
            data: {
              category: "WORKER_WAGE",
              amount,
              description: `Оплата за заказ #${ord.displayId}`,
              date: new Date(),
              orderId: ord.id,
              workerId: rec.workerId,
              recordedById: userId,
            },
          });
        }
      }
    }

    return ord;
  });

  auditLog(request.log, {
    entity: "order",
    entityId: params.data.id,
    action: "worker_status_change",
    actorId: userId,
    actorName: request.user?.fullName,
    changes: {
      status: { before: order.status, after: body.data.status },
    },
    meta: { workerId: worker.id },
  }, request.server.prisma);

  // Fire-and-forget: notify admin/managers when worker changes order status
  const statusLabel = body.data.status === "IN_PROGRESS" ? "начал(а) уборку" : "завершил(а) уборку";
  sendPushToRole(request.server.prisma, ["ADMIN", "MANAGER"], {
    title: `Заказ #${updated.displayId}`,
    body: `${request.user?.fullName} ${statusLabel}`,
    url: "/admin",
    tag: `worker-status-${updated.id}`,
  }).catch(() => {});

  return reply.code(200).send(serializeOrder(updated, worker.id));
}

// Worker stats
export async function getWorkerStatsController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const userId = request.user?.sub;
  if (!userId) {
    return reply.code(401).send({ statusCode: 401, error: "Unauthorized" });
  }

  const worker = await request.server.prisma.worker.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!worker) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: "Профиль работника не найден",
    });
  }

  const query = request.query as Record<string, string>;
  const from = query?.from || "";
  const to = query?.to || "";

  // Build date filter from explicit from/to params
  let dateFilter: Record<string, unknown> | undefined;
  if (from || to) {
    dateFilter = {};
    if (from) dateFilter.gte = new Date(from);
    if (to) {
      const toDate = new Date(to);
      toDate.setHours(23, 59, 59, 999);
      dateFilter.lte = toDate;
    }
  }

  const whereBase = {
    workers: { some: { workerId: worker.id } },
    status: "COMPLETED" as const,
    ...(dateFilter ? { updatedAt: dateFilter } : {}),
  };

  const wherePay = {
    workerId: worker.id,
    order: {
      status: "COMPLETED" as const,
      ...(dateFilter ? { updatedAt: dateFilter } : {}),
    },
  };

  const [completedOrders, totalRevenue, workerPayRecords] = await request.server.prisma.$transaction([
    request.server.prisma.order.count({ where: whereBase }),
    request.server.prisma.order.aggregate({
      where: whereBase,
      _sum: { quotedPrice: true },
    }),
    request.server.prisma.orderWorker.findMany({
      where: wherePay,
      include: {
        order: { select: { quotedPrice: true, reviewRating: true } },
      },
    }),
  ]);

  // Calculate personal earnings
  let personalEarnings = 0;
  for (const rec of workerPayRecords) {
    const orderPrice = Number(rec.order.quotedPrice?.toString() ?? 0);
    if (rec.payType === "fixed") {
      personalEarnings += Number(rec.payValue.toString());
    } else {
      personalEarnings += orderPrice * (Number(rec.payValue.toString()) / 100);
    }
  }

  // Calculate average rating
  const ratings = workerPayRecords
    .map((rec) => rec.order.reviewRating)
    .filter((r): r is number => r != null);
  const avgRating = ratings.length > 0
    ? (ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(1)
    : null;

  return reply.code(200).send({
    completedOrders,
    totalRevenue: totalRevenue._sum.quotedPrice?.toString() ?? "0",
    personalEarnings: personalEarnings.toString(),
    avgRating,
    ratedOrders: ratings.length,
  });
}
