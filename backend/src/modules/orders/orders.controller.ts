import type { FastifyReply, FastifyRequest } from "fastify";
import { createPublicOrderSchema, publicOrderIdSchema, rateOrderSchema } from "./orders.schema.js";
import { serializeOrderPublic, parseAddons } from "../../lib/serializers.js";
import { computeServerPrice } from "../../lib/pricing.js";
import { MAX_DISPLAY_ID_RETRIES } from "../../config/constants.js";
import { generateDisplayId } from "../../lib/utils.js";
import { checkSlotAvailable, validateDateRange, validateLeadTime } from "../../lib/slots.js";
import { sendPushToRole } from "../../lib/push.js";

export async function createPublicOrderController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  request.log.info("POST /orders - creating new order");
  const body = createPublicOrderSchema.safeParse(request.body);

  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные заказа",
      details: body.error.flatten()
    });
  }

  const input = body.data;

  // Validate date range
  const [datePart] = input.scheduledStart.split("T");
  const dateValidation = validateDateRange(datePart);
  if (!dateValidation.valid) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: dateValidation.error,
    });
  }

  // Validate lead time (3 hours minimum)
  const leadValidation = validateLeadTime(datePart, input.scheduledStart.split("T")[1]);
  if (!leadValidation.valid) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: leadValidation.error,
    });
  }

  const service = await request.server.prisma.service.findUnique({
    where: { slug: input.serviceSlug },
    select: { id: true, slug: true, title: true, isActive: true, basePrice: true, currency: true }
  });

  if (!service || !service.isActive) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Service '${input.serviceSlug}' not found or unavailable`
    });
  }

  // ─── Promo code handling ───────────────────────────────────────────────
  let promoCodeRecord: { id: string; isActive: boolean; discountType: string; discountValue: import("@prisma/client").Prisma.Decimal; commissionType: string; commissionValue: import("@prisma/client").Prisma.Decimal; expiresAt: Date | null; maxUses: number | null; useCount: number } | null = null;
  let promoDiscount = 0;
  let promoCommission = 0;

  if (input.promoCode) {
    promoCodeRecord = await request.server.prisma.promoCode.findUnique({
      where: { code: input.promoCode.toUpperCase() },
    });

    if (promoCodeRecord && promoCodeRecord.isActive) {
      if (promoCodeRecord.expiresAt && promoCodeRecord.expiresAt < new Date()) {
        promoCodeRecord = null;
      }
      if (promoCodeRecord && promoCodeRecord.maxUses && promoCodeRecord.useCount >= promoCodeRecord.maxUses) {
        promoCodeRecord = null;
      }
    } else {
      promoCodeRecord = null;
    }

    if (promoCodeRecord) {
      const basePrice = Number(service.basePrice);
      const area = input.areaValue || 0;
      let orderTotal = basePrice * area;

      if (input.addons && input.addons.length > 0) {
        const { ADDON_PRICES } = await import("../../../../shared/pricing.js");
        for (const addon of input.addons) {
          const unitPrice = ADDON_PRICES[addon.slug] || 0;
          orderTotal += unitPrice * addon.qty;
        }
      }

      // Discount
      if (promoCodeRecord.discountType === "percent") {
        promoDiscount = Math.round(orderTotal * Number(promoCodeRecord.discountValue) / 100);
      } else {
        promoDiscount = Number(promoCodeRecord.discountValue);
      }

      // Commission — always from payment amount (after discount)
      const commissionBasis = orderTotal - promoDiscount;
      if (promoCodeRecord.commissionType === "percent") {
        promoCommission = Math.round(commissionBasis * Number(promoCodeRecord.commissionValue) / 100);
      } else {
        promoCommission = Number(promoCodeRecord.commissionValue);
      }
    }
  }

  const telegramUsername = input.telegramUsername?.trim() || null;

  let order;

  for (let attempt = 0; attempt < MAX_DISPLAY_ID_RETRIES; attempt++) {
    const displayId = generateDisplayId();
    try {
      order = await request.server.prisma.$transaction(async (tx) => {
        // Atomic slot availability check
        const slotCheck = await checkSlotAvailable(tx, datePart, input.scheduledStart.split("T")[1]);
        if (!slotCheck.available) {
          throw new Error(`SLOT_FULL: Слот ${input.scheduledStart.split("T")[1]} на ${datePart} полностью занят`);
        }

        const created = await tx.order.create({
          data: {
            displayId,
            service: { connect: { id: service.id } },
            serviceSlug: service.slug,
            serviceTitle: service.title,
            propertyType: input.propertyType,
            areaValue: input.areaValue,
            areaUnit: input.areaUnit,
            rooms: input.rooms,
            bathrooms: input.bathrooms,
            scheduledStart: new Date(input.scheduledStart),
            scheduledEnd: input.scheduledEnd ? new Date(input.scheduledEnd) : null,
            timezone: input.timezone,
            customerName: input.customerName,
            customerPhone: input.customerPhone,
            customerEmail: input.customerEmail,
            telegramUsername: telegramUsername,
            telegramUserId: input.telegramUserId ?? null,
            telegramProfileUrl: input.telegramProfileUrl,
            addressLine1: input.addressLine1,
            addressLine2: input.addressLine2,
            city: input.city,
            state: input.state,
            postalCode: input.postalCode,
            callbackPreference: input.callbackPreference,
            callbackStart: input.callbackStart ? new Date(input.callbackStart) : null,
            callbackEnd: input.callbackEnd ? new Date(input.callbackEnd) : null,
            status: "NEW",
            quotedPrice: computeServerPrice(Number(service.basePrice), input.areaValue, input.addons, !!promoCodeRecord) - promoDiscount,
            currency: service.currency,
            source: input.source || "website",
            utmSource: input.utmSource ?? null,
            utmCampaign: input.utmCampaign ?? null,
            utmMedium: input.utmMedium ?? null,
            addons: input.addons ?? undefined,
            comment: input.comment || null,
            ...(promoCodeRecord ? { promoCode: { connect: { id: promoCodeRecord.id } } } : {}),
            promoDiscount: promoDiscount > 0 ? promoDiscount : null,
            promoCommission: promoCommission > 0 ? promoCommission : null,
          }
        });

        // Atomically increment promo code usage inside the transaction
        if (promoCodeRecord) {
          const updated = await tx.promoCode.updateMany({
            where: {
              id: promoCodeRecord.id,
              isActive: true,
              ...(promoCodeRecord.maxUses ? { useCount: { lt: promoCodeRecord.maxUses } } : {}),
            },
            data: { useCount: { increment: 1 } },
          });
          if (updated.count === 0) {
            throw new Error("PROMO_EXHAUSTED: Промокод уже использован");
          }
        }

        return created;
      });
      break; // Success — exit retry loop
    } catch (err) {
      if (err instanceof Error && err.message.startsWith("SLOT_FULL:")) {
        return reply.code(409).send({
          statusCode: 409,
          error: "Conflict",
          message: err.message.replace("SLOT_FULL: ", ""),
        });
      }
      if (err instanceof Error && err.message.startsWith("PROMO_EXHAUSTED:")) {
        return reply.code(409).send({
          statusCode: 409,
          error: "Conflict",
          message: err.message.replace("PROMO_EXHAUSTED: ", ""),
        });
      }
      // Unique constraint violation on displayId — retry with new ID
      if (err instanceof Error && err.message.includes("Unique constraint")) {
        continue;
      }
      throw err;
    }
  }

  if (!order) {
    return reply.code(500).send({
      statusCode: 500,
      error: "Internal Server Error",
      message: "Не удалось сгенерировать уникальный ID заказа",
    });
  }

  request.server.prisma.coldCall.create({
    data: {
      source: order.utmSource || "Заявка с сайта",
      sourceRef: order.id,
      contactName: order.customerName,
      phone: order.customerPhone,
      email: order.customerEmail,
      telegramUsername: order.telegramUsername,
      status: "NOT_CONTACTED",
    },
  }).catch((err) => request.log.warn({ err, orderId: order.id }, "Failed to create cold call"));

  // Fire-and-forget: notify admin/managers of new order
  sendPushToRole(request.server.prisma, ["ADMIN", "MANAGER"], {
    title: "Новая заявка",
    body: `Поступила заявка #${order.displayId} — ${order.serviceTitle}`,
    url: "/admin",
    tag: `new-order-${order.id}`,
  }).catch((err) => request.log.warn({ err, orderId: order.id }, "Push notification failed"));

  return reply.code(201).send(serializeOrderPublic(order));
}

// ─── Public: Get order by ID (for tracking page) — minimal PII ──────────────

export async function getPublicOrderController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const params = publicOrderIdSchema.safeParse(request.params);
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID заказа",
      details: params.error.flatten(),
    });
  }
  const { id } = params.data;

  const order = await request.server.prisma.order.findUnique({
    where: { id }
  });

  if (!order) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: "Заказ не найден"
    });
  }

  return reply.code(200).send({
    id: order.id,
    displayId: order.displayId,
    status: order.status,
    serviceTitle: order.serviceTitle,
    serviceSlug: order.serviceSlug,
    propertyType: order.propertyType,
    areaValue: order.areaValue,
    areaUnit: order.areaUnit,
    quotedPrice: order.quotedPrice?.toString() ?? null,
    currency: order.currency,
    addons: parseAddons(order.addons),
    scheduledStart: order.scheduledStart.toISOString(),
    scheduledEnd: order.scheduledEnd?.toISOString() ?? null,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    telegramUsername: order.telegramUsername,
    addressLine1: order.addressLine1,
    comment: order.comment,
    reviewRating: order.reviewRating,
    reviewComment: order.reviewComment,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString()
  });
}

// ─── Public: Rate a completed order ───────────────────────────────────────

export async function rateOrderController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const params = publicOrderIdSchema.safeParse(request.params);
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID заказа",
      details: params.error.flatten(),
    });
  }
  const { id } = params.data;

  const bodyResult = rateOrderSchema.safeParse(request.body);
  if (!bodyResult.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные оценки",
      details: bodyResult.error.flatten(),
    });
  }
  const { rating, comment } = bodyResult.data;

  const order = await request.server.prisma.order.findUnique({
    where: { id },
    select: { id: true, displayId: true, status: true, reviewRating: true },
  });

  if (!order) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: "Заказ не найден"
    });
  }

  if (order.status !== "COMPLETED") {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Заказ можно оценить только после завершения"
    });
  }

  if (order.reviewRating != null) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Заказ уже был оценён"
    });
  }

  // Atomic update: only update if reviewRating is still null (prevents double-rating race)
  const result = await request.server.prisma.order.updateMany({
    where: { id, reviewRating: null },
    data: {
      reviewRating: rating,
      reviewComment: comment || null,
    },
  });

  if (result.count === 0) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Заказ уже был оценён"
    });
  }

  // Fire-and-forget: notify admin/managers of new rating
  sendPushToRole(request.server.prisma, ["ADMIN", "MANAGER"], {
    title: "Новая оценка",
    body: `Заказ #${order.displayId}: ${rating}⭐`,
    url: "/admin",
    tag: `rating-${order.id}`,
  }).catch(() => {});

  return reply.code(200).send({
    reviewRating: rating,
    reviewComment: comment || null,
  });
}
