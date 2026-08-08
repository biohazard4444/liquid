import type { FastifyReply, FastifyRequest } from "fastify";
import { auditLog } from "../../../lib/audit.js";
import {
  createPromoCodeSchema,
  updatePromoCodeSchema,
  promoCodeIdParamsSchema,
  type CreatePromoCodeInput,
  type UpdatePromoCodeInput,
} from "./promocodes.schema.js";

function serializePromoCode(p: any) {
  return {
    id: p.id,
    code: p.code,
    description: p.description,
    discountType: p.discountType,
    discountValue: p.discountValue?.toString() ?? "0",
    commissionType: p.commissionType,
    commissionValue: p.commissionValue?.toString() ?? "0",
    maxUses: p.maxUses,
    useCount: p.useCount,
    expiresAt: p.expiresAt?.toISOString() ?? null,
    isActive: p.isActive,
    createdBy: p.createdBy,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

// ─── List promo codes ─────────────────────────────────────────────────────

export async function listPromoCodesController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const query = request.query as { page?: string; limit?: string; search?: string };
  const page = Math.max(1, parseInt(query.page || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(query.limit || "20", 10)));
  const search = query.search?.trim();

  const where: any = {};
  if (search) {
    where.OR = [
      { code: { contains: search.toUpperCase() } },
      { description: { contains: search } },
    ];
  }

  const [data, total] = await Promise.all([
    request.server.prisma.promoCode.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    request.server.prisma.promoCode.count({ where }),
  ]);

  return reply.code(200).send({
    data: data.map(serializePromoCode),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// ─── Create promo code ────────────────────────────────────────────────────

export async function createPromoCodeController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const body = createPromoCodeSchema.safeParse(request.body);
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные промокода",
      details: body.error.flatten(),
    });
  }

  const input: CreatePromoCodeInput = body.data;
  const code = input.code.toUpperCase();

  // Check uniqueness
  const existing = await request.server.prisma.promoCode.findUnique({ where: { code } });
  if (existing) {
    return reply.code(409).send({
      statusCode: 409,
      error: "Conflict",
      message: "Промокод уже существует",
    });
  }

  const promoCode = await request.server.prisma.promoCode.create({
    data: {
      code,
      description: input.description,
      discountType: input.discountType,
      discountValue: input.discountValue,
      commissionType: input.commissionType,
      commissionValue: input.commissionValue,
      maxUses: input.maxUses ?? null,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      createdBy: request.user?.sub,
    },
  });

  auditLog(request.log, {
    entity: "promo_code",
    entityId: promoCode.id,
    action: "create",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: { code: { before: null, after: code } },
  }, request.server.prisma);

  return reply.code(201).send(serializePromoCode(promoCode));
}

// ─── Update promo code ────────────────────────────────────────────────────

export async function updatePromoCodeController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const params = promoCodeIdParamsSchema.safeParse(request.params);
  const body = updatePromoCodeSchema.safeParse(request.body);

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID промокода",
    });
  }
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные для обновления",
      details: body.error.flatten(),
    });
  }

  const input: UpdatePromoCodeInput = body.data;

  const existing = await request.server.prisma.promoCode.findUnique({
    where: { id: params.data.id },
  });
  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: "Промокод не найден",
    });
  }

  const updateData: any = {};
  if (input.code !== undefined) {
    const newCode = input.code.toUpperCase();
    const duplicate = await request.server.prisma.promoCode.findUnique({ where: { code: newCode } });
    if (duplicate && duplicate.id !== params.data.id) {
      return reply.code(409).send({
        statusCode: 409,
        error: "Conflict",
        message: "Промокод уже существует",
      });
    }
    updateData.code = newCode;
  }
  if (input.description !== undefined) updateData.description = input.description;
  if (input.discountType !== undefined) updateData.discountType = input.discountType;
  if (input.discountValue !== undefined) updateData.discountValue = input.discountValue;
  if (input.commissionType !== undefined) updateData.commissionType = input.commissionType;
  if (input.commissionValue !== undefined) updateData.commissionValue = input.commissionValue;
  if (input.maxUses !== undefined) updateData.maxUses = input.maxUses;
  if (input.expiresAt !== undefined) updateData.expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
  if (input.isActive !== undefined) updateData.isActive = input.isActive;

  const updated = await request.server.prisma.promoCode.update({
    where: { id: params.data.id },
    data: updateData,
  });

  auditLog(request.log, {
    entity: "promo_code",
    entityId: updated.id,
    action: "update",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: updateData,
  }, request.server.prisma);

  return reply.code(200).send(serializePromoCode(updated));
}

// ─── Delete promo code ────────────────────────────────────────────────────

export async function deletePromoCodeController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const params = promoCodeIdParamsSchema.safeParse(request.params);
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID промокода",
    });
  }

  const existing = await request.server.prisma.promoCode.findUnique({
    where: { id: params.data.id },
  });
  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: "Промокод не найден",
    });
  }

  await request.server.prisma.promoCode.delete({
    where: { id: params.data.id },
  });

  auditLog(request.log, {
    entity: "promo_code",
    entityId: params.data.id,
    action: "delete",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: { code: { before: existing.code, after: "DELETED" } },
  }, request.server.prisma);

  return reply.code(200).send({ success: true });
}

// ─── Validate promo code (public) ─────────────────────────────────────────

export async function validatePromoCodeController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const body = request.body as { code?: string };
  const code = body.code?.trim().toUpperCase();

  if (!code) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Введите промокод",
    });
  }

  const promoCode = await request.server.prisma.promoCode.findUnique({
    where: { code },
  });

  if (!promoCode || !promoCode.isActive) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: "Промокод не найден",
    });
  }

  if (promoCode.expiresAt && promoCode.expiresAt < new Date()) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Срок действия промокода истёк",
    });
  }

  if (promoCode.maxUses && promoCode.useCount >= promoCode.maxUses) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Промокод больше не действует",
    });
  }

  return reply.code(200).send({
    valid: true,
    code: promoCode.code,
    description: promoCode.description,
    discountType: promoCode.discountType,
    discountValue: promoCode.discountValue.toString(),
  });
}
