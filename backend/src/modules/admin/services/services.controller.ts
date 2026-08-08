import type { FastifyReply, FastifyRequest } from "fastify"
import type { Prisma } from "@prisma/client"
import { auditLog } from "../../../lib/audit.js"
import { serializeService, serializeTier } from "../../../lib/serializers.js"
import {
  createServiceSchema,
  updateServiceSchema,
  serviceIdParamsSchema,
  createTierSchema,
  updateTierSchema,
  tierIdParamsSchema,
} from "./services.schema.js"

// ─── Service Controllers ─────────────────────────────────────────────────────

export async function createServiceController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = createServiceSchema.safeParse(request.body)
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные услуги",
      details: body.error.flatten(),
    })
  }

  const existing = await request.server.prisma.service.findUnique({
    where: { slug: body.data.slug },
    select: { id: true },
  })
  if (existing) {
    return reply.code(409).send({
      statusCode: 409,
      error: "Conflict",
      message: `Service with slug '${body.data.slug}' already exists`,
    })
  }

  const service = await request.server.prisma.service.create({
    data: {
      ...body.data,
      pricingRules: body.data.pricingRules as Prisma.InputJsonValue | undefined,
    },
    include: {
      tiers: { orderBy: { sortOrder: "asc" } },
    },
  })

  auditLog(request.log, {
    entity: "service",
    entityId: service.id,
    action: "create",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    meta: { slug: service.slug, title: service.title },
  }, request.server.prisma)

  return reply.code(201).send(serializeService(service))
}

export async function listServicesController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const services = await request.server.prisma.service.findMany({
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
    include: {
      tiers: { orderBy: { sortOrder: "asc" } },
    },
  })

  return reply.code(200).send(services.map(serializeService))
}

export async function getServiceController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = serviceIdParamsSchema.safeParse(request.params)
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID услуги",
      details: params.error.flatten(),
    })
  }

  const service = await request.server.prisma.service.findUnique({
    where: { id: params.data.id },
    include: {
      tiers: { orderBy: { sortOrder: "asc" } },
    },
  })

  if (!service) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Service with ID '${params.data.id}' not found`,
    })
  }

  return reply.code(200).send(serializeService(service))
}

export async function updateServiceController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = serviceIdParamsSchema.safeParse(request.params)
  const body = updateServiceSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID услуги",
      details: params.error.flatten(),
    })
  }
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные услуги",
      details: body.error.flatten(),
    })
  }

  const existing = await request.server.prisma.service.findUnique({
    where: { id: params.data.id },
    select: { id: true, slug: true },
  })
  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Service with ID '${params.data.id}' not found`,
    })
  }

  if (body.data.slug && body.data.slug !== existing.slug) {
    const slugConflict = await request.server.prisma.service.findUnique({
      where: { slug: body.data.slug },
      select: { id: true },
    })
    if (slugConflict) {
      return reply.code(409).send({
        statusCode: 409,
        error: "Conflict",
        message: `Service with slug '${body.data.slug}' already exists`,
      })
    }
  }

  const service = await request.server.prisma.service.update({
    where: { id: params.data.id },
    data: {
      ...body.data,
      pricingRules: body.data.pricingRules as Prisma.InputJsonValue | undefined,
    },
    include: {
      tiers: { orderBy: { sortOrder: "asc" } },
    },
  })

  auditLog(request.log, {
    entity: "service",
    entityId: params.data.id,
    action: "update",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    meta: { updatedFields: Object.keys(body.data) },
  }, request.server.prisma)

  return reply.code(200).send(serializeService(service))
}

export async function deleteServiceController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = serviceIdParamsSchema.safeParse(request.params)
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID услуги",
      details: params.error.flatten(),
    })
  }

  const existing = await request.server.prisma.service.findUnique({
    where: { id: params.data.id },
    select: { id: true },
  })
  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Service with ID '${params.data.id}' not found`,
    })
  }

  await request.server.prisma.service.delete({
    where: { id: params.data.id },
  })

  auditLog(request.log, {
    entity: "service",
    entityId: params.data.id,
    action: "delete",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
  }, request.server.prisma)

  return reply.code(204).send()
}

// ─── Tier Controllers ─────────────────────────────────────────────────────────

export async function createTierController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = serviceIdParamsSchema.safeParse(request.params)
  const body = createTierSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID услуги",
      details: params.error.flatten(),
    })
  }
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные тарифа",
      details: body.error.flatten(),
    })
  }

  const service = await request.server.prisma.service.findUnique({
    where: { id: params.data.id },
    select: { id: true },
  })
  if (!service) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Service with ID '${params.data.id}' not found`,
    })
  }

  const tier = await request.server.prisma.servicePricingTier.create({
    data: {
      ...body.data,
      serviceId: params.data.id,
    },
  })

  return reply.code(201).send(serializeTier(tier))
}

export async function listTiersController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = serviceIdParamsSchema.safeParse(request.params)
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID услуги",
      details: params.error.flatten(),
    })
  }

  const tiers = await request.server.prisma.servicePricingTier.findMany({
    where: { serviceId: params.data.id },
    orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
  })

  return reply.code(200).send(tiers.map(serializeTier))
}

export async function updateTierController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = tierIdParamsSchema.safeParse(request.params)
  const body = updateTierSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID тарифа",
      details: params.error.flatten(),
    })
  }
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные тарифа",
      details: body.error.flatten(),
    })
  }

  const existing = await request.server.prisma.servicePricingTier.findUnique({
    where: { id: params.data.id },
    select: { id: true, serviceId: true },
  })
  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Tier with ID '${params.data.id}' not found`,
    })
  }

  const tier = await request.server.prisma.servicePricingTier.update({
    where: { id: params.data.id },
    data: body.data,
  })

  return reply.code(200).send(serializeTier(tier))
}

export async function deleteTierController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = tierIdParamsSchema.safeParse(request.params)
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID тарифа",
      details: params.error.flatten(),
    })
  }

  const existing = await request.server.prisma.servicePricingTier.findUnique({
    where: { id: params.data.id },
    select: { id: true },
  })
  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Tier with ID '${params.data.id}' not found`,
    })
  }

  await request.server.prisma.servicePricingTier.delete({
    where: { id: params.data.id },
  })

  return reply.code(204).send()
}
