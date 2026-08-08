import type { FastifyReply, FastifyRequest } from "fastify"
import type { Prisma } from "@prisma/client"
import { auditLog } from "../../../lib/audit.js"
import {
  listColdCallsQuerySchema,
  coldCallIdParamsSchema,
  createColdCallSchema,
  updateColdCallSchema,
  updateColdCallStatusSchema,
  createColdCallNoteSchema,
  importColdCallsSchema,
} from "./cold-calls.schema.js"

type ColdCallWithRelations = Prisma.ColdCallGetPayload<{
  include: {
    potentialService: { select: { id: true; slug: true; title: true } }
    assignedTo: { select: { id: true; fullName: true; email: true } }
    notes: {
      orderBy: { createdAt: "desc" }
      include: { manager: { select: { id: true; fullName: true } } }
    }
  }
}>

type ColdCallNoteWithManager = Prisma.ColdCallNoteGetPayload<{
  include: { manager: { select: { id: true; fullName: true } } }
}>

function serializeColdCall(call: ColdCallWithRelations) {
  return {
    id: call.id,
    source: call.source,
    sourceRef: call.sourceRef,
    companyName: call.companyName,
    contactName: call.contactName,
    phone: call.phone,
    email: call.email,
    telegramUsername: call.telegramUsername,
    telegramProfileUrl: call.telegramProfileUrl,
    potentialService: call.potentialService
      ? {
          id: call.potentialService.id,
          slug: call.potentialService.slug,
          title: call.potentialService.title,
        }
      : null,
    status: call.status,
    preferredCallbackAt: call.preferredCallbackAt?.toISOString() ?? null,
    lastContactedAt: call.lastContactedAt?.toISOString() ?? null,
    nextFollowUpAt: call.nextFollowUpAt?.toISOString() ?? null,
    assignedTo: call.assignedTo
      ? {
          id: call.assignedTo.id,
          fullName: call.assignedTo.fullName,
          email: call.assignedTo.email,
        }
      : null,
    notes: call.notes.map(serializeNote),
    createdAt: call.createdAt.toISOString(),
    updatedAt: call.updatedAt.toISOString(),
  }
}

function serializeNote(note: ColdCallNoteWithManager) {
  return {
    id: note.id,
    body: note.body,
    manager: note.manager
      ? { id: note.manager.id, fullName: note.manager.fullName }
      : null,
    createdAt: note.createdAt.toISOString(),
  }
}

const NOTE_INCLUDE = {
  orderBy: { createdAt: "desc" as const },
  include: {
    manager: { select: { id: true, fullName: true } },
  },
}

const BASE_INCLUDE = {
  potentialService: { select: { id: true, slug: true, title: true } },
  assignedTo: { select: { id: true, fullName: true, email: true } },
  notes: NOTE_INCLUDE,
}

// ─── Handlers ─────────────────────────────────────────────────────────────

export async function listColdCallsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = listColdCallsQuerySchema.safeParse(request.query)
  if (!query.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные параметры запроса",
      details: query.error.flatten(),
    })
  }

  const { status, assignedTo, nextFollowUpFrom, nextFollowUpTo, page, limit } =
    query.data
  const offset = (page - 1) * limit

  const where: Prisma.ColdCallWhereInput = {}

  if (status) {
    where.status = status
  }
  if (assignedTo) {
    where.assignedToId = assignedTo
  }
  if (nextFollowUpFrom || nextFollowUpTo) {
    where.nextFollowUpAt = {}
    if (nextFollowUpFrom) {
      where.nextFollowUpAt.gte = new Date(nextFollowUpFrom)
    }
    if (nextFollowUpTo) {
      where.nextFollowUpAt.lte = new Date(nextFollowUpTo)
    }
  }

  const [calls, total] = await request.server.prisma.$transaction([
    request.server.prisma.coldCall.findMany({
      where,
      include: BASE_INCLUDE,
      orderBy: [{ nextFollowUpAt: "asc" }, { createdAt: "desc" }],
      skip: offset,
      take: limit,
    }),
    request.server.prisma.coldCall.count({ where }),
  ])

  return reply.code(200).send({
    data: calls.map(serializeColdCall),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  })
}

export async function getColdCallController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = coldCallIdParamsSchema.safeParse(request.params)
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID холодного звонка",
      details: params.error.flatten(),
    })
  }

  const call = await request.server.prisma.coldCall.findUnique({
    where: { id: params.data.id },
    include: BASE_INCLUDE,
  })

  if (!call) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Cold call with ID '${params.data.id}' not found`,
    })
  }

  return reply.code(200).send(serializeColdCall(call))
}

export async function createColdCallController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = createColdCallSchema.safeParse(request.body)
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные холодного звонка",
      details: body.error.flatten(),
    })
  }

  const data = body.data

  if (data.potentialServiceId) {
    const service = await request.server.prisma.service.findUnique({
      where: { id: data.potentialServiceId },
      select: { id: true },
    })
    if (!service) {
      return reply.code(400).send({
        statusCode: 400,
        error: "Bad Request",
        message: `Service with ID '${data.potentialServiceId}' not found`,
      })
    }
  }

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

  const call = await request.server.prisma.coldCall.create({
    data: {
      source: data.source,
      sourceRef: data.sourceRef,
      companyName: data.companyName,
      contactName: data.contactName,
      phone: data.phone,
      email: data.email,
      telegramUsername: data.telegramUsername,
      telegramProfileUrl: data.telegramProfileUrl,
      potentialServiceId: data.potentialServiceId,
      assignedToId: data.assignedToId,
      preferredCallbackAt: data.preferredCallbackAt
        ? new Date(data.preferredCallbackAt)
        : null,
      nextFollowUpAt: data.nextFollowUpAt
        ? new Date(data.nextFollowUpAt)
        : null,
    },
    include: BASE_INCLUDE,
  })

  return reply.code(201).send(serializeColdCall(call))
}

export async function updateColdCallController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = coldCallIdParamsSchema.safeParse(request.params)
  const body = updateColdCallSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID холодного звонка",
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

  const existing = await request.server.prisma.coldCall.findUnique({
    where: { id: params.data.id },
    select: { id: true, contactName: true, phone: true, email: true, status: true, assignedToId: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Cold call with ID '${params.data.id}' not found`,
    })
  }

  const data = body.data

  if (data.potentialServiceId) {
    const service = await request.server.prisma.service.findUnique({
      where: { id: data.potentialServiceId },
      select: { id: true },
    })
    if (!service) {
      return reply.code(400).send({
        statusCode: 400,
        error: "Bad Request",
        message: `Service with ID '${data.potentialServiceId}' not found`,
      })
    }
  }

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

  const call = await request.server.prisma.coldCall.update({
    where: { id: params.data.id },
    data: {
      ...data,
      preferredCallbackAt: data.preferredCallbackAt
        ? new Date(data.preferredCallbackAt)
        : data.preferredCallbackAt === null
          ? null
          : undefined,
      nextFollowUpAt: data.nextFollowUpAt
        ? new Date(data.nextFollowUpAt)
        : data.nextFollowUpAt === null
          ? null
          : undefined,
      lastContactedAt: data.lastContactedAt
        ? new Date(data.lastContactedAt)
        : data.lastContactedAt === null
          ? null
          : undefined,
    },
    include: BASE_INCLUDE,
  })

  auditLog(request.log, {
    entity: "cold_call",
    entityId: params.data.id,
    action: "update",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      contactName: { before: existing.contactName, after: data.contactName ?? existing.contactName },
      phone: { before: existing.phone, after: data.phone ?? existing.phone },
      email: { before: existing.email, after: data.email ?? existing.email },
      status: { before: existing.status, after: call.status },
      assignedToId: { before: existing.assignedToId, after: data.assignedToId ?? existing.assignedToId },
    },
  }, request.server.prisma)

  return reply.code(200).send(serializeColdCall(call))
}

export async function updateColdCallStatusController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = coldCallIdParamsSchema.safeParse(request.params)
  const body = updateColdCallStatusSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID холодного звонка",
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

  const existing = await request.server.prisma.coldCall.findUnique({
    where: { id: params.data.id },
    select: { id: true, status: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Cold call with ID '${params.data.id}' not found`,
    })
  }

  const call = await request.server.prisma.coldCall.update({
    where: { id: params.data.id },
    data: {
      status: body.data.status,
      nextFollowUpAt: body.data.nextFollowUpAt
        ? new Date(body.data.nextFollowUpAt)
        : body.data.nextFollowUpAt === null
          ? null
          : undefined,
    },
    include: BASE_INCLUDE,
  })

  auditLog(request.log, {
    entity: "cold_call",
    entityId: params.data.id,
    action: "status_change",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      status: { before: existing.status, after: body.data.status },
    },
  }, request.server.prisma)

  return reply.code(200).send(serializeColdCall(call))
}

export async function createColdCallNoteController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = coldCallIdParamsSchema.safeParse(request.params)
  const body = createColdCallNoteSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID холодного звонка",
      details: params.error.flatten(),
    })
  }
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные заметки",
      details: body.error.flatten(),
    })
  }

  const existing = await request.server.prisma.coldCall.findUnique({
    where: { id: params.data.id },
    select: { id: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Cold call with ID '${params.data.id}' not found`,
    })
  }

  const note = await request.server.prisma.coldCallNote.create({
    data: {
      coldCallId: params.data.id,
      managerId: request.user?.sub ?? null,
      body: body.data.body,
    },
    include: {
      manager: { select: { id: true, fullName: true } },
    },
  })

  auditLog(request.log, {
    entity: "cold_call",
    entityId: params.data.id,
    action: "note_added",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    meta: { noteId: note.id, notePreview: body.data.body.slice(0, 100) },
  }, request.server.prisma)

  return reply.code(201).send(serializeNote(note))
}

export async function importColdCallsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = importColdCallsSchema.safeParse(request.body)
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные для импорта",
      details: body.error.flatten(),
    })
  }

  const results = {
    created: 0,
    skipped: 0,
    errors: [] as { index: number; phone: string; reason: string }[],
  }

  // Batch insert in chunks of 100
  const BATCH_SIZE = 100
  for (let i = 0; i < body.data.rows.length; i += BATCH_SIZE) {
    const chunk = body.data.rows.slice(i, i + BATCH_SIZE)
    const data = chunk.map((row, idx) => ({
      source: row.source,
      sourceRef: row.sourceRef,
      companyName: row.companyName,
      contactName: row.contactName,
      phone: row.phone,
      email: row.email,
      telegramUsername: row.telegramUsername,
      potentialServiceId: row.potentialServiceId,
      assignedToId: row.assignedToId,
      preferredCallbackAt: row.preferredCallbackAt
        ? new Date(row.preferredCallbackAt)
        : null,
      nextFollowUpAt: row.nextFollowUpAt
        ? new Date(row.nextFollowUpAt)
        : null,
      status: "NOT_CONTACTED" as const,
    }))

    try {
      const result = await request.server.prisma.coldCall.createMany({
        data,
      })
      results.created += result.count
      results.skipped += chunk.length - result.count
    } catch (error) {
      // Fallback to individual inserts for this chunk
      for (let j = 0; j < chunk.length; j++) {
        const row = chunk[j]
        try {
          await request.server.prisma.coldCall.create({
            data: data[j],
          })
          results.created++
        } catch (innerError) {
          results.skipped++
          results.errors.push({
            index: i + j,
            phone: row.phone,
            reason: "Duplicate or invalid data",
          })
        }
      }
    }
  }

  return reply.code(201).send({
    message: `Import complete: ${results.created} created, ${results.skipped} skipped`,
    ...results,
  })
}

// ─── Stats ────────────────────────────────────────────────────────────────

export async function getColdCallStatsController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const now = new Date()
  const [total, byStatus, upcomingFollowUps, unassigned] =
    await request.server.prisma.$transaction([
      request.server.prisma.coldCall.count(),
      request.server.prisma.coldCall.groupBy({
        by: ["status"],
        _count: { id: true },
        orderBy: { status: "asc" },
      }),
      request.server.prisma.coldCall.count({
        where: {
          nextFollowUpAt: { gte: now },
        },
      }),
      request.server.prisma.coldCall.count({
        where: {
          assignedToId: null,
        },
      }),
    ])

  const statusCounts: Record<string, number> = {
    NOT_CONTACTED: 0,
    IN_PROGRESS: 0,
    DECLINED: 0,
    SUCCESSFUL: 0,
    CALL_BACK: 0,
  }
  for (const row of byStatus) {
    const count = row._count as { id: number } | undefined
    statusCounts[row.status] = count?.id ?? 0
  }

  return reply.code(200).send({
    total,
    byStatus: statusCounts,
    upcomingFollowUps,
    unassigned,
  })
}
