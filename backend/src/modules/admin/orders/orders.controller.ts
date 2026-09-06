import type { FastifyReply, FastifyRequest } from "fastify"
import type { Prisma } from "@prisma/client"
import { auditLog } from "../../../lib/audit.js"
import { sendPushToUser, sendPushToRole } from "../../../lib/push.js"
import { serializeOrderAdmin } from "../../../lib/serializers.js"
import { computeServerPrice } from "../../../lib/pricing.js"
import { generateDisplayId } from "../../../lib/utils.js"
import { checkSlotAvailable } from "../../../lib/slots.js"
import { MAX_DISPLAY_ID_RETRIES } from "../../../config/constants.js"
import {
  listOrdersQuerySchema,
  orderIdParamsSchema,
  updateOrderSchema,
  updateOrderStatusSchema,
  createAdminOrderSchema,
  processOrderSchema,
  updateOrderFullSchema,
  assignWorkersSchema,
} from "./orders.schema.js"

// Status transition state machine — prevents invalid status changes
const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  NEW: ["CONFIRMED", "IN_PROGRESS", "CANCELLED"],
  CONFIRMED: ["IN_PROGRESS", "CANCELLED", "NEW"],        // ← откат
  IN_PROGRESS: ["COMPLETED", "CANCELLED", "CONFIRMED"],  // ← откат
  COMPLETED: [],        // terminal state
  CANCELLED: ["NEW"],   // can only re-open to NEW
}

const ORDER_INCLUDE = {
  service: { select: { id: true, slug: true, title: true } },
  assignedTo: { select: { id: true, fullName: true, email: true } },
  workers: {
    include: {
      worker: { select: { id: true, name: true, phone: true } },
    },
  },
} satisfies Prisma.OrderInclude

// ─── Handlers ─────────────────────────────────────────────────────────────

export async function listOrdersController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = listOrdersQuerySchema.safeParse(request.query)
  if (!query.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные параметры запроса",
      details: query.error.flatten(),
    })
  }

  const {
    status,
    callStatus,
    callProcessStatus,
    source,
    workerId,
    from,
    to,
    sort,
    page,
    limit,
  } = query.data
  const offset = (page - 1) * limit

  const where: Prisma.OrderWhereInput = {}

  if (status) {
    where.status = status
  }
  if (callStatus) {
    where.callStatus = callStatus
  }
  if (callProcessStatus) {
    where.callProcessStatus = callProcessStatus
  }
  if (source) {
    where.source = source
  }
  if (workerId) {
    where.workers = { some: { workerId } }
  }
  if (from || to) {
    where.createdAt = {}
    if (from) where.createdAt.gte = new Date(from)
    if (to) where.createdAt.lte = new Date(to)
  }

  // Parse sort param (e.g. "createdAt:desc" or "scheduledStart:asc")
  const [sortField, sortDirection] = sort.split(":")
  const orderBy: Prisma.OrderOrderByWithRelationInput =
    sortField === "scheduledStart"
      ? { scheduledStart: sortDirection === "asc" ? "asc" : "desc" }
      : { createdAt: sortDirection === "asc" ? "asc" : "desc" }

  const [orders, total] = await request.server.prisma.$transaction([
    request.server.prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy,
      skip: offset,
      take: limit,
    }),
    request.server.prisma.order.count({ where }),
  ])

  return reply.code(200).send({
    data: orders.map(serializeOrderAdmin),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  })
}

export async function getOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = orderIdParamsSchema.safeParse(request.params)
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID заказа",
      details: params.error.flatten(),
    })
  }

  const order = await request.server.prisma.order.findUnique({
    where: { id: params.data.id },
    include: ORDER_INCLUDE,
  })

  if (!order) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Order with ID '${params.data.id}' not found`,
    })
  }

  return reply.code(200).send(serializeOrderAdmin(order))
}

export async function updateOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = orderIdParamsSchema.safeParse(request.params)
  const body = updateOrderSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID заказа",
      details: params.error.flatten(),
    })
  }
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные для обновления",
      details: body.error.flatten(),
    })
  }

  const existing = await request.server.prisma.order.findUnique({
    where: { id: params.data.id },
    select: { id: true, managerNotes: true, assignedToId: true, quotedPrice: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Order with ID '${params.data.id}' not found`,
    })
  }

  const data = body.data

  if (data.assignedToId) {
    const user = await request.server.prisma.user.findUnique({
      where: { id: data.assignedToId },
      select: { id: true },
    })
    if (!user) {
      return reply.code(400).send({
        statusCode: 400,
        error: "Bad Request",
        message: `User with ID '${data.assignedToId}' not found`,
      })
    }
  }

  const order = await request.server.prisma.order.update({
    where: { id: params.data.id },
    data: {
      managerNotes: data.managerNotes,
      assignedToId: data.assignedToId,
      quotedPrice: data.quotedPrice,
    },
    include: ORDER_INCLUDE,
  })

  auditLog(request.log, {
    entity: "order",
    entityId: params.data.id,
    action: "update",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      managerNotes: { before: existing.managerNotes, after: data.managerNotes ?? existing.managerNotes },
      assignedToId: { before: existing.assignedToId, after: data.assignedToId ?? existing.assignedToId },
      quotedPrice: { before: existing.quotedPrice?.toString(), after: data.quotedPrice?.toString() ?? existing.quotedPrice?.toString() },
    },
  }, request.server.prisma)

  return reply.code(200).send(serializeOrderAdmin(order))
}

export async function updateOrderStatusController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = orderIdParamsSchema.safeParse(request.params)
  const body = updateOrderStatusSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID заказа",
      details: params.error.flatten(),
    })
  }
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные статуса",
      details: body.error.flatten(),
    })
  }

  const existing = await request.server.prisma.order.findUnique({
    where: { id: params.data.id },
    select: { id: true, status: true, callStatus: true, promoCodeId: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Order with ID '${params.data.id}' not found`,
    })
  }

  // Validate status transition
  if (body.data.status) {
    const allowed = VALID_STATUS_TRANSITIONS[existing.status] ?? []
    if (!allowed.includes(body.data.status)) {
      return reply.code(409).send({
        statusCode: 409,
        error: "Conflict",
        message: `Cannot transition from '${existing.status}' to '${body.data.status}'. Allowed: ${allowed.join(", ") || "none (terminal state)"}`,
      })
    }
  }

  const updateData: Record<string, unknown> = {}

  if (body.data.status) updateData.status = body.data.status
  if (body.data.callStatus) updateData.callStatus = body.data.callStatus

  // Auto-record cleaning timestamps on status transitions
  if (body.data.status === "IN_PROGRESS" && existing.status !== "IN_PROGRESS") {
    updateData.cleaningStartedAt = new Date()
  }
  if (body.data.status === "COMPLETED" && existing.status !== "COMPLETED") {
    updateData.cleaningFinishedAt = new Date()
  }

  const order = await request.server.prisma.$transaction(async (tx) => {
    const ord = await tx.order.update({
      where: { id: params.data.id },
      data: updateData,
      include: ORDER_INCLUDE,
    })

    // Roll back promo code usage count when order is cancelled
    if (body.data.status === "CANCELLED" && existing.promoCodeId) {
      await tx.promoCode.update({
        where: { id: existing.promoCodeId },
        data: { useCount: { decrement: 1 } },
      })
    }

    // Auto-create worker wage expenses when order is completed
    if (body.data.status === "COMPLETED" && existing.status !== "COMPLETED") {
      request.log.info({ orderId: ord.id, status: body.data.status, from: existing.status, promoCommission: ord.promoCommission, promoCodeId: ord.promoCodeId, quotedPrice: ord.quotedPrice }, "COMPLETED transition — creating expenses")

      const payRecords = await tx.orderWorker.findMany({
        where: { orderId: params.data.id },
      })
      const orderPrice = Number(ord.quotedPrice?.toString() ?? 0)
      for (const rec of payRecords) {
        const payVal = Number(rec.payValue?.toString() ?? 0)
        const amount = rec.payType === "percent"
          ? Math.round(orderPrice * payVal / 100)
          : payVal
        if (amount > 0) {
          await tx.expense.create({
            data: {
              category: "WORKER_WAGE",
              amount,
              description: `Оплата за заказ #${ord.displayId}`,
              date: new Date(),
              orderId: ord.id,
              workerId: rec.workerId,
              recordedById: request.user!.sub,
            },
          })
        }
      }

      // Auto-create promo commission expense
      const rawPromo = ord.promoCommission
      const commission = Number(rawPromo?.toString() ?? 0)
      request.log.info({ orderId: ord.id, rawPromo, commission }, "PROMO_COMMISSION check")
      if (commission > 0) {
        const promoCode = ord.promoCodeId
          ? await tx.promoCode.findUnique({ where: { id: ord.promoCodeId }, select: { code: true } })
          : null
        await tx.expense.create({
          data: {
            category: "PROMO_COMMISSION",
            amount: commission,
            description: `Комиссия промокода${promoCode ? ` "${promoCode.code}"` : ""} за заказ #${ord.displayId}`,
            date: new Date(),
            orderId: ord.id,
            recordedById: request.user!.sub,
          },
        })
        request.log.info({ orderId: ord.id, commission }, "PROMO_COMMISSION expense CREATED")
      } else {
        request.log.warn({ orderId: ord.id, rawPromo, commission, promoCodeId: ord.promoCodeId }, "PROMO_COMMISSION SKIPPED — commission is 0 or less")
      }
    }

    return ord
  })

  auditLog(request.log, {
    entity: "order",
    entityId: params.data.id,
    action: "status_change",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      ...(body.data.status
        ? { status: { before: existing.status, after: body.data.status } }
        : {}),
      ...(body.data.callStatus
        ? { callStatus: { before: existing.callStatus, after: body.data.callStatus } }
        : {}),
    },
  }, request.server.prisma)

  // Fire-and-forget: notify assigned workers about status change
  if (body.data.status) {
    const statusLabels: Record<string, string> = {
      CONFIRMED: "подтверждён", IN_PROGRESS: "в работе",
      COMPLETED: "завершён", CANCELLED: "отменён", NEW: "переоткрыт",
    };
    const label = statusLabels[body.data.status] ?? body.data.status;
    request.server.prisma.orderWorker.findMany({
      where: { orderId: params.data.id },
      include: { worker: { select: { userId: true } } },
    }).then((ows) => {
      for (const ow of ows) {
        if (ow.worker.userId) {
          sendPushToUser(request.server.prisma, ow.worker.userId, {
            title: `Заказ #${order.displayId}`,
            body: `Статус изменён: ${label}`,
            url: "/worker",
            tag: `status-${order.id}`,
          }).catch(() => {});
        }
      }
    }).catch(() => {});
  }

  return reply.code(200).send(serializeOrderAdmin(order))
}

export async function deleteOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = orderIdParamsSchema.safeParse(request.params)
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID заказа",
      details: params.error.flatten(),
    })
  }

  const existing = await request.server.prisma.order.findUnique({
    where: { id: params.data.id },
    select: { id: true, status: true, callStatus: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Order with ID '${params.data.id}' not found`,
    })
  }

  await request.server.prisma.order.delete({
    where: { id: params.data.id },
  })

  auditLog(request.log, {
    entity: "order",
    entityId: params.data.id,
    action: "delete",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: { status: { before: existing.status, after: "DELETED" } },
  }, request.server.prisma)

  return reply.code(200).send({ message: "Заказ удалён" })
}

// ─── Create Admin Order (phone source) ────────────────────────────────────

export async function createAdminOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = createAdminOrderSchema.safeParse(request.body)
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные заказа",
      details: body.error.flatten(),
    })
  }

  const input = body.data

  const service = await request.server.prisma.service.findUnique({
    where: { slug: input.serviceSlug },
    select: { id: true, slug: true, title: true, isActive: true, basePrice: true, currency: true },
  })

  if (!service || !service.isActive) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Service '${input.serviceSlug}' not found or unavailable`,
    })
  }

  const serverPrice =
    input.quotedPrice ?? computeServerPrice(Number(service.basePrice), input.areaValue, input.addons)

  // ─── Promo code handling ───────────────────────────────────────────────
  let promoCodeRecord: any = null
  let promoDiscount = 0
  let promoCommission = 0

  if (input.promoCode) {
    promoCodeRecord = await request.server.prisma.promoCode.findUnique({
      where: { code: input.promoCode.toUpperCase() },
    })

    if (promoCodeRecord && promoCodeRecord.isActive) {
      if (promoCodeRecord.expiresAt && promoCodeRecord.expiresAt < new Date()) {
        promoCodeRecord = null
      }
      if (promoCodeRecord && promoCodeRecord.maxUses && promoCodeRecord.useCount >= promoCodeRecord.maxUses) {
        promoCodeRecord = null
      }
    } else {
      promoCodeRecord = null
    }

    if (promoCodeRecord) {
      const orderTotal = serverPrice

      if (promoCodeRecord.discountType === "percent") {
        promoDiscount = Math.round(orderTotal * Number(promoCodeRecord.discountValue) / 100)
      } else {
        promoDiscount = Number(promoCodeRecord.discountValue)
      }

      const commissionBasis = orderTotal - promoDiscount
      if (promoCodeRecord.commissionType === "percent") {
        promoCommission = Math.round(commissionBasis * Number(promoCodeRecord.commissionValue) / 100)
      } else {
        promoCommission = Number(promoCodeRecord.commissionValue)
      }
      request.log.info({ code: input.promoCode, orderTotal, promoDiscount, commissionBasis, promoCommission, commissionType: promoCodeRecord.commissionType, commissionValue: promoCodeRecord.commissionValue }, "Admin order promo code calculated")
    }
  }

  let order: any

  for (let attempt = 0; attempt < MAX_DISPLAY_ID_RETRIES; attempt++) {
    const displayId = generateDisplayId()
    try {
      order = await request.server.prisma.$transaction(async (tx) => {
        // Slot availability check (unless override is enabled)
        if (input.scheduledStart && !input.slotOverride) {
          const [datePart] = input.scheduledStart.split("T")
          const timePart = input.scheduledStart.split("T")[1]
          if (datePart && timePart) {
            const slotCheck = await checkSlotAvailable(tx, datePart, timePart)
            if (!slotCheck.available) {
              throw new Error(`SLOT_FULL: Слот ${timePart} на ${datePart} полностью занят`)
            }
          }
        }

        const created = await tx.order.create({
          data: {
            displayId,
            service: { connect: { id: service.id } },
            serviceSlug: service.slug,
            serviceTitle: service.title,
            propertyType: input.propertyType,
            areaValue: input.areaValue,
            areaUnit: "m²",
            rooms: input.rooms,
            bathrooms: input.bathrooms,
            scheduledStart: input.scheduledStart ? new Date(input.scheduledStart) : new Date(),
            scheduledEnd: input.scheduledEnd ? new Date(input.scheduledEnd) : null,
            timezone: input.timezone,
            customerName: input.customerName,
            customerPhone: input.customerPhone,
            customerEmail: input.customerEmail,
            telegramUsername: input.telegramUsername,
            addressLine1: input.addressLine1,
            addressLine2: input.addressLine2,
            city: input.city,
            status: "CONFIRMED",
            callProcessStatus: "NEW",
            quotedPrice: serverPrice - promoDiscount,
            currency: service.currency,
            source: "phone",
            addons: input.addons ?? undefined,
            comment: input.comment,
            managerNotes: input.managerNotes,
            ...(promoCodeRecord ? { promoCode: { connect: { id: promoCodeRecord.id } } } : {}),
            promoDiscount: promoDiscount > 0 ? promoDiscount : null,
            promoCommission: promoCommission > 0 ? promoCommission : null,
          },
          include: ORDER_INCLUDE,
        })

        // Atomically increment promo code usage inside the transaction
        if (promoCodeRecord) {
          const updated = await tx.promoCode.updateMany({
            where: {
              id: promoCodeRecord.id,
              isActive: true,
              ...(promoCodeRecord.maxUses ? { useCount: { lt: promoCodeRecord.maxUses } } : {}),
            },
            data: { useCount: { increment: 1 } },
          })
          if (updated.count === 0) {
            throw new Error("PROMO_EXHAUSTED: Промокод уже использован")
          }
        }

        return created
      })
      request.log.info({ orderId: order.id, displayId: order.displayId, promoCommission: order.promoCommission, promoCodeId: (order as any).promoCodeId, quotedPrice: order.quotedPrice }, "Admin order created")
      break
    } catch (err) {
      if (err instanceof Error && err.message.startsWith("SLOT_FULL:")) {
        return reply.code(409).send({
          statusCode: 409,
          error: "Conflict",
          message: err.message.replace("SLOT_FULL: ", ""),
        })
      }
      if (err instanceof Error && err.message.startsWith("PROMO_EXHAUSTED:")) {
        return reply.code(409).send({
          statusCode: 409,
          error: "Conflict",
          message: err.message.replace("PROMO_EXHAUSTED: ", ""),
        })
      }
      if (err instanceof Error && err.message.includes("Unique constraint")) {
        continue
      }
      throw err
    }
  }

  if (!order) {
    return reply.code(500).send({
      statusCode: 500,
      error: "Internal Server Error",
      message: "Не удалось сгенерировать уникальный ID заказа",
    })
  }

  // Log override usage for audit
  if (input.slotOverride) {
    auditLog(request.log, {
      entity: "order",
      entityId: order.id,
      action: "slot_override",
      actorId: request.user?.sub,
    actorName: request.user?.fullName,
      meta: {
        scheduledStart: input.scheduledStart,
        note: "Admin override: slot was full but override was used",
      },
    }, request.server.prisma)
  }

  auditLog(request.log, {
    entity: "order",
    entityId: order.id,
    action: "create",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      source: { before: null, after: "phone" },
      customerName: { before: null, after: order.customerName },
      serviceSlug: { before: null, after: order.serviceSlug },
    },
  }, request.server.prisma)

  return reply.code(201).send(serializeOrderAdmin(order))
}

// ─── Process Order (call result workflow) ─────────────────────────────────

export async function processOrderController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = orderIdParamsSchema.safeParse(request.params)
  const body = processOrderSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID заказа",
      details: params.error.flatten(),
    })
  }
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные обработки",
      details: body.error.flatten(),
    })
  }

  const existing = await request.server.prisma.order.findUnique({
    where: { id: params.data.id },
    select: { id: true, status: true, callProcessStatus: true, cancelReason: true, promoCodeId: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Order with ID '${params.data.id}' not found`,
    })
  }

  const { result, nextFollowUpAt, assignedWorkers, teamBudget, quotedPrice, managerNotes } = body.data

  const updateData: Prisma.OrderUpdateInput = {}
  const changes: Record<string, { before: unknown; after: unknown }> = {}

  // Set call process status
  updateData.callProcessStatus = result
  changes.callProcessStatus = { before: existing.callProcessStatus, after: result }

  if (result === "CALLBACK") {
    // Schedule next follow-up
    updateData.nextFollowUpAt = new Date(nextFollowUpAt!)
    changes.nextFollowUpAt = { before: null, after: nextFollowUpAt }

    if (managerNotes) {
      updateData.managerNotes = managerNotes
      changes.managerNotes = { before: null, after: managerNotes }
    }
  } else if (result === "DECLINED") {
    // Auto-set client status to CANCELLED
    const allowed = VALID_STATUS_TRANSITIONS[existing.status] ?? []
    if (!allowed.includes("CANCELLED")) {
      return reply.code(409).send({
        statusCode: 409,
        error: "Conflict",
        message: `Cannot cancel order in '${existing.status}' status`,
      })
    }

    updateData.status = "CANCELLED"
    changes.status = { before: existing.status, after: "CANCELLED" }

    if (body.data.cancelReason) {
      updateData.cancelReason = body.data.cancelReason
      changes.cancelReason = { before: existing.cancelReason ?? null, after: body.data.cancelReason }
    }

    if (managerNotes) {
      updateData.managerNotes = managerNotes
      changes.managerNotes = { before: null, after: managerNotes }
    }
  } else if (result === "ACCEPTED") {
    // Auto-set client status to CONFIRMED
    const allowed = VALID_STATUS_TRANSITIONS[existing.status] ?? []
    if (!allowed.includes("CONFIRMED")) {
      return reply.code(409).send({
        statusCode: 409,
        error: "Conflict",
        message: `Cannot confirm order in '${existing.status}' status`,
      })
    }

    updateData.status = "CONFIRMED"
    changes.status = { before: existing.status, after: "CONFIRMED" }

    // Assign workers if provided
    if (assignedWorkers && assignedWorkers.length > 0) {
      // Validate workers exist
      const workerIds = assignedWorkers.map((w) => w.workerId);
      const workers = await request.server.prisma.worker.findMany({
        where: { id: { in: workerIds }, isActive: true },
        select: { id: true },
      })
      if (workers.length !== workerIds.length) {
        return reply.code(400).send({
          statusCode: 400,
          error: "Bad Request",
          message: "Один или несколько ID работников недействительны",
        })
      }

      // Replace worker assignments with pay data (wrapped in try/catch for resilience)
      try {
        await request.server.prisma.orderWorker.deleteMany({
          where: { orderId: params.data.id },
        })
        await request.server.prisma.orderWorker.createMany({
          data: assignedWorkers.map((w) => ({
            orderId: params.data.id,
            workerId: w.workerId,
            payType: w.payType,
            payValue: w.payValue,
          })),
        })
      } catch (err) {
        request.log.warn({ err }, "Failed to update worker assignments")
      }
      changes.workers = { before: null, after: assignedWorkers.map((w) => w.workerId) }
    }

    // Set team budget if provided
    if (teamBudget !== undefined) {
      updateData.teamBudget = teamBudget
      changes.teamBudget = { before: null, after: teamBudget }
    }

    // Update price if provided
    if (quotedPrice !== undefined) {
      updateData.quotedPrice = quotedPrice
      changes.quotedPrice = { before: null, after: quotedPrice }
    }

    if (managerNotes) {
      updateData.managerNotes = managerNotes
      changes.managerNotes = { before: null, after: managerNotes }
    }
  }

  const order = await request.server.prisma.order.update({
    where: { id: params.data.id },
    data: updateData,
    include: ORDER_INCLUDE,
  })

  // Roll back promo code usage count when order is cancelled via DECLINED
  if (result === "DECLINED" && existing.promoCodeId) {
    request.server.prisma.promoCode.update({
      where: { id: existing.promoCodeId },
      data: { useCount: { decrement: 1 } },
    }).catch((err) => request.log.warn({ err }, "Failed to rollback promo code usage"))
  }

  auditLog(request.log, {
    entity: "order",
    entityId: params.data.id,
    action: "process",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes,
  }, request.server.prisma)

  // Fire-and-forget: notify assigned workers when order is ACCEPTED
  if (result === "ACCEPTED" && assignedWorkers && assignedWorkers.length > 0) {
    for (const w of assignedWorkers) {
      request.server.prisma.worker.findUnique({
        where: { id: w.workerId },
        select: { userId: true, name: true },
      }).then((workerRecord) => {
        if (workerRecord?.userId) {
          sendPushToUser(request.server.prisma, workerRecord.userId, {
            title: "Новое назначение",
            body: `Вы назначены на заказ #${order.displayId} — ${order.serviceTitle}`,
            url: "/worker",
            tag: `assign-${order.id}`,
          }).catch(() => {});
        }
      }).catch(() => {});
    }
  }

  return reply.code(200).send(serializeOrderAdmin(order))
}

// ─── Full Order Update (any field) ────────────────────────────────────────

export async function updateOrderFullController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = orderIdParamsSchema.safeParse(request.params)
  const body = updateOrderFullSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID заказа",
      details: params.error.flatten(),
    })
  }
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные для обновления",
      details: body.error.flatten(),
    })
  }

  const existing = await request.server.prisma.order.findUnique({
    where: { id: params.data.id },
    select: {
      id: true, status: true, displayId: true,
      customerName: true, customerPhone: true, customerEmail: true,
      telegramUsername: true, scheduledStart: true, scheduledEnd: true,
      propertyType: true, areaValue: true, rooms: true, bathrooms: true,
      addressLine1: true, addressLine2: true, city: true, serviceSlug: true,
      addons: true, comment: true, quotedPrice: true, managerNotes: true, source: true,
      sourceDetail: true, cancelReason: true, reviewRating: true, reviewComment: true,
      cleaningStartedAt: true, cleaningFinishedAt: true,
    },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Order with ID '${params.data.id}' not found`,
    })
  }

  const data = body.data
  const updateData: Record<string, unknown> = {}
  const changes: Record<string, { before: unknown; after: unknown }> = {}

  // Map fields with before/after tracking
  const fieldMap: [string, string, (v: unknown) => unknown][] = [
    ["customerName", "customerName", (v) => v],
    ["customerEmail", "customerEmail", (v) => v ?? null],
    ["telegramUsername", "telegramUsername", (v) => v ?? null],
    ["propertyType", "propertyType", (v) => v ?? null],
    ["rooms", "rooms", (v) => v ?? null],
    ["bathrooms", "bathrooms", (v) => v ?? null],
    ["addressLine1", "addressLine1", (v) => v ?? null],
    ["addressLine2", "addressLine2", (v) => v ?? null],
    ["city", "city", (v) => v ?? null],
    ["comment", "comment", (v) => v ?? null],
    ["managerNotes", "managerNotes", (v) => v ?? null],
    ["source", "source", (v) => v],
    ["sourceDetail", "sourceDetail", (v) => v ?? null],
    ["cancelReason", "cancelReason", (v) => v ?? null],
    ["reviewComment", "reviewComment", (v) => v ?? null],
  ]

  for (const [key, dbField, transform] of fieldMap) {
    const val = (data as Record<string, unknown>)[key]
    if (val !== undefined) {
      const before = (existing as Record<string, unknown>)[dbField]
      const after = transform(val)
      if (JSON.stringify(before) !== JSON.stringify(after)) {
        updateData[dbField] = after
        changes[dbField] = { before, after }
      }
    }
  }

  // Phone — normalize digits for comparison
  if (data.customerPhone !== undefined) {
    const normalize = (p: string) => p.replace(/\D/g, "");
    const before = normalize(existing.customerPhone);
    const after = normalize(data.customerPhone);
    if (before !== after) {
      updateData.customerPhone = data.customerPhone;
      changes.customerPhone = { before: existing.customerPhone, after: data.customerPhone };
    }
  }

  // Date fields
  if (data.scheduledStart !== undefined) {
    const before = existing.scheduledStart
    const after = data.scheduledStart
    const beforeTime = before ? new Date(before).getTime() : 0
    const afterTime = after ? new Date(after).getTime() : 0
    if (beforeTime !== afterTime) {
      updateData.scheduledStart = new Date(after)
      changes.scheduledStart = { before, after }
    }
  }

  if (data.scheduledEnd !== undefined) {
    const before = existing.scheduledEnd
    const after = data.scheduledEnd ?? null
    const beforeTime = before ? new Date(before).getTime() : 0
    const afterTime = after ? new Date(after).getTime() : 0
    if (beforeTime !== afterTime) {
      updateData.scheduledEnd = data.scheduledEnd ? new Date(data.scheduledEnd) : null
      changes.scheduledEnd = { before, after }
    }
  }

  if (data.cleaningStartedAt !== undefined) {
    const before = existing.cleaningStartedAt
    const after = data.cleaningStartedAt ?? null
    const beforeTime = before ? new Date(before).getTime() : 0
    const afterTime = after ? new Date(after).getTime() : 0
    if (beforeTime !== afterTime) {
      updateData.cleaningStartedAt = data.cleaningStartedAt ? new Date(data.cleaningStartedAt) : null
      changes.cleaningStartedAt = { before, after }
    }
  }

  if (data.cleaningFinishedAt !== undefined) {
    const before = existing.cleaningFinishedAt
    const after = data.cleaningFinishedAt ?? null
    const beforeTime = before ? new Date(before).getTime() : 0
    const afterTime = after ? new Date(after).getTime() : 0
    if (beforeTime !== afterTime) {
      updateData.cleaningFinishedAt = data.cleaningFinishedAt ? new Date(data.cleaningFinishedAt) : null
      changes.cleaningFinishedAt = { before, after }
    }
  }

  // Numeric fields
  if (data.areaValue !== undefined) {
    if (existing.areaValue !== data.areaValue) {
      updateData.areaValue = data.areaValue
      changes.areaValue = { before: existing.areaValue, after: data.areaValue }
    }
  }

  if (data.reviewRating !== undefined) {
    const before = existing.reviewRating
    const after = data.reviewRating ?? null
    if (before !== after) {
      updateData.reviewRating = after
      changes.reviewRating = { before, after }
    }
  }

  if (data.quotedPrice !== undefined) {
    const before = existing.quotedPrice?.toString()
    const after = data.quotedPrice.toString()
    if (before !== after) {
      updateData.quotedPrice = data.quotedPrice
      changes.quotedPrice = { before, after }
    }
  }

  // Addons
  if (data.addons !== undefined) {
    const before = existing.addons
    const after = data.addons
    const beforeStr = typeof before === "string" ? before : JSON.stringify(before)
    const afterStr = JSON.stringify(after)
    if (beforeStr !== afterStr) {
      updateData.addons = after
      changes.addons = { before, after }
    }
  }

  // Service change (look up new service)
  if (data.serviceSlug !== undefined && data.serviceSlug !== existing.serviceSlug) {
    const newService = await request.server.prisma.service.findUnique({
      where: { slug: data.serviceSlug },
      select: { id: true, slug: true, title: true, isActive: true, basePrice: true, currency: true },
    })

    if (!newService || !newService.isActive) {
      return reply.code(400).send({
        statusCode: 400,
        error: "Bad Request",
        message: `Service '${data.serviceSlug}' not found or unavailable`,
      })
    }

    updateData.serviceId = newService.id
    updateData.serviceSlug = newService.slug
    updateData.serviceTitle = newService.title
    updateData.currency = newService.currency

    // Recalculate price if area is set (use new areaValue if provided, else existing)
    const effectiveArea = data.areaValue ?? existing.areaValue
    if (effectiveArea && data.quotedPrice === undefined) {
      const addons = data.addons ?? (() => {
        try { return JSON.parse(String(existing.addons)) } catch { return [] }
      })()
      updateData.quotedPrice = computeServerPrice(Number(newService.basePrice), effectiveArea, addons)
    }

    changes.serviceSlug = { before: existing.serviceSlug, after: newService.slug }
  }

  if (Object.keys(updateData).length === 0) {
    return reply.code(200).send(serializeOrderAdmin(existing as any))
  }

  const order = await request.server.prisma.order.update({
    where: { id: params.data.id },
    data: updateData,
    include: ORDER_INCLUDE,
  })

  // Sync WORKER_WAGE expenses when price changes on COMPLETED order
  if (existing.status === "COMPLETED" && updateData.quotedPrice !== undefined) {
    try {
      const newPrice = Number(updateData.quotedPrice)
      const payRecords = await request.server.prisma.orderWorker.findMany({
        where: { orderId: params.data.id },
      })
      const existingExpenses = await request.server.prisma.expense.findMany({
        where: { orderId: params.data.id, category: "WORKER_WAGE" },
      })
      const expenseByWorker = new Map(existingExpenses.filter((e) => e.workerId).map((e) => [e.workerId!, e]))

      for (const rec of payRecords) {
        const payVal = Number(rec.payValue?.toString() ?? 0)
        const amount = rec.payType === "percent"
          ? Math.round(newPrice * payVal / 100)
          : payVal
        const exp = expenseByWorker.get(rec.workerId)
        if (exp) {
          if (Number(exp.amount.toString()) !== amount) {
            await request.server.prisma.expense.update({
              where: { id: exp.id },
              data: { amount },
            })
          }
        } else if (amount > 0) {
          await request.server.prisma.expense.create({
            data: {
              category: "WORKER_WAGE",
              amount,
              description: `Оплата за заказ #${existing.displayId}`,
              date: new Date(),
              orderId: params.data.id,
              workerId: rec.workerId,
              recordedById: request.user!.sub,
            },
          })
        }
      }
    } catch (err) {
      request.log.warn({ err }, "Failed to sync worker wage expenses")
    }
  }

  // Sync PROMO_COMMISSION expense for COMPLETED orders
  if (existing.status === "COMPLETED") {
    try {
      const freshOrder = await request.server.prisma.order.findUnique({
        where: { id: params.data.id },
        select: { promoCommission: true, promoCodeId: true, displayId: true },
      })
      const commission = Number(freshOrder?.promoCommission?.toString() ?? 0)
      const existingPromoExpense = await request.server.prisma.expense.findFirst({
        where: { orderId: params.data.id, category: "PROMO_COMMISSION" },
      })
      if (commission > 0 && existingPromoExpense) {
        if (Number(existingPromoExpense.amount.toString()) !== commission) {
          await request.server.prisma.expense.update({
            where: { id: existingPromoExpense.id },
            data: { amount: commission },
          })
        }
      } else if (commission > 0 && !existingPromoExpense) {
        const promoCode = freshOrder?.promoCodeId
          ? await request.server.prisma.promoCode.findUnique({ where: { id: freshOrder.promoCodeId }, select: { code: true } })
          : null
        await request.server.prisma.expense.create({
          data: {
            category: "PROMO_COMMISSION",
            amount: commission,
            description: `Комиссия промокода${promoCode ? ` "${promoCode.code}"` : ""} за заказ #${freshOrder?.displayId}`,
            date: new Date(),
            orderId: params.data.id,
            recordedById: request.user!.sub,
          },
        })
      } else if (commission === 0 && existingPromoExpense) {
        await request.server.prisma.expense.delete({ where: { id: existingPromoExpense.id } })
      }
    } catch (err) {
      request.log.warn({ err }, "Failed to sync promo commission expense")
    }
  }

  auditLog(request.log, {
    entity: "order",
    entityId: params.data.id,
    action: "update",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes,
  }, request.server.prisma)

  return reply.code(200).send(serializeOrderAdmin(order))
}

// ─── Assign Workers ───────────────────────────────────────────────────────

export async function assignWorkersController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = orderIdParamsSchema.safeParse(request.params)
  const body = assignWorkersSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID заказа",
      details: params.error.flatten(),
    })
  }
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные работника",
      details: body.error.flatten(),
    })
  }

  const existing = await request.server.prisma.order.findUnique({
    where: { id: params.data.id },
    select: { id: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Order with ID '${params.data.id}' not found`,
    })
  }

  // Validate workers exist
  const workers = await request.server.prisma.worker.findMany({
    where: { id: { in: body.data.workerIds }, isActive: true },
    select: { id: true },
  })
  if (workers.length !== body.data.workerIds.length) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Один или несколько ID работников недействительны",
    })
  }

  // Replace assignments with pay data
  const workerPayMap = new Map(
    (body.data.workerPay || []).map((wp) => [wp.workerId, wp])
  );
  await request.server.prisma.$transaction([
    request.server.prisma.orderWorker.deleteMany({ where: { orderId: params.data.id } }),
    request.server.prisma.orderWorker.createMany({
      data: body.data.workerIds.map((workerId) => {
        const pay = workerPayMap.get(workerId);
        return {
          orderId: params.data.id,
          workerId,
          payType: pay?.payType || "fixed",
          payValue: pay?.payValue || 0,
        };
      }),
    }),
    ...(body.data.teamBudget !== undefined ? [
      request.server.prisma.order.update({
        where: { id: params.data.id },
        data: { teamBudget: body.data.teamBudget },
      }),
    ] : []),
  ])

  // Sync WORKER_WAGE expenses when order is COMPLETED
  try {
    const currentOrder = await request.server.prisma.order.findUnique({
      where: { id: params.data.id },
      select: { status: true, quotedPrice: true, displayId: true },
    })
    if (currentOrder?.status === "COMPLETED") {
      const orderPrice = Number(currentOrder.quotedPrice?.toString() ?? 0)
      const existingExpenses = await request.server.prisma.expense.findMany({
        where: { orderId: params.data.id, category: "WORKER_WAGE" },
      })
      const expenseByWorker = new Map(existingExpenses.filter((e) => e.workerId).map((e) => [e.workerId!, e]))

      for (const workerId of body.data.workerIds) {
        const pay = workerPayMap.get(workerId)
        const payVal = Number(pay?.payValue || 0)
        const amount = pay?.payType === "percent"
          ? Math.round(orderPrice * payVal / 100)
          : payVal
        const existing = expenseByWorker.get(workerId)
        if (existing) {
          if (Number(existing.amount.toString()) !== amount) {
            await request.server.prisma.expense.update({
              where: { id: existing.id },
              data: { amount },
            })
          }
        } else if (amount > 0) {
          await request.server.prisma.expense.create({
            data: {
              category: "WORKER_WAGE",
              amount,
              description: `Оплата за заказ #${currentOrder.displayId}`,
              date: new Date(),
              orderId: params.data.id,
              workerId,
              recordedById: request.user!.sub,
            },
          })
        }
      }
      // Remove expenses for workers no longer assigned
      for (const [wid, exp] of expenseByWorker) {
        if (!body.data.workerIds.includes(wid)) {
          await request.server.prisma.expense.delete({ where: { id: exp.id } })
        }
    }
    }
  } catch (err) {
    request.log.warn({ err }, "Failed to sync worker wage expenses")
  }

  // Sync PROMO_COMMISSION expense for COMPLETED orders
  try {
    const currentOrder = await request.server.prisma.order.findUnique({
      where: { id: params.data.id },
      select: { status: true, promoCommission: true, promoCodeId: true, displayId: true },
    })
    if (currentOrder?.status === "COMPLETED") {
      const commission = Number(currentOrder.promoCommission?.toString() ?? 0)
      const existingPromoExpense = await request.server.prisma.expense.findFirst({
        where: { orderId: params.data.id, category: "PROMO_COMMISSION" },
      })
      if (commission > 0 && existingPromoExpense) {
        if (Number(existingPromoExpense.amount.toString()) !== commission) {
          await request.server.prisma.expense.update({
            where: { id: existingPromoExpense.id },
            data: { amount: commission },
          })
        }
      } else if (commission > 0 && !existingPromoExpense) {
        const promoCode = currentOrder.promoCodeId
          ? await request.server.prisma.promoCode.findUnique({ where: { id: currentOrder.promoCodeId }, select: { code: true } })
          : null
        await request.server.prisma.expense.create({
          data: {
            category: "PROMO_COMMISSION",
            amount: commission,
            description: `Комиссия промокода${promoCode ? ` "${promoCode.code}"` : ""} за заказ #${currentOrder.displayId}`,
            date: new Date(),
            orderId: params.data.id,
            recordedById: request.user!.sub,
          },
        })
      } else if (commission === 0 && existingPromoExpense) {
        await request.server.prisma.expense.delete({ where: { id: existingPromoExpense.id } })
      }
    }
  } catch (err) {
    request.log.warn({ err }, "Failed to sync promo commission expense")
  }

  const order = await request.server.prisma.order.findUnique({
    where: { id: params.data.id },
    include: ORDER_INCLUDE,
  })

  if (!order) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Order with ID '${params.data.id}' not found after update`,
    })
  }

  auditLog(request.log, {
    entity: "order",
    entityId: params.data.id,
    action: "assign_workers",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      workers: { before: null, after: body.data.workerIds },
    },
  }, request.server.prisma)

  // Fire-and-forget: notify newly assigned workers
  for (const workerId of body.data.workerIds) {
    request.server.prisma.worker.findUnique({
      where: { id: workerId },
      select: { userId: true, name: true },
    }).then((workerRecord) => {
      if (workerRecord?.userId) {
        sendPushToUser(request.server.prisma, workerRecord.userId, {
          title: "Новое назначение",
          body: `Вы назначены на заказ #${order.displayId} — ${order.serviceTitle}`,
          url: "/worker",
          tag: `assign-${order.id}`,
        }).catch(() => {});
      }
    }).catch(() => {});
  }

  return reply.code(200).send(serializeOrderAdmin(order))
}
