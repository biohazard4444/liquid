import type { FastifyReply, FastifyRequest } from "fastify"
import bcrypt from "bcryptjs"
import { randomBytes } from "node:crypto"
import { auditLog } from "../../../lib/audit.js"
import { SALT_ROUNDS } from "../../../config/crypto.js"
import {
  createWorkerSchema,
  updateWorkerSchema,
  workerIdParamsSchema,
} from "./workers.schema.js"

function serializeWorker(worker: {
  id: string
  name: string
  phone: string | null
  email: string | null
  telegram: string | null
  isActive: boolean
  userId: string | null
  user?: { role: string } | null
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: worker.id,
    name: worker.name,
    phone: worker.phone,
    email: worker.email,
    telegram: worker.telegram,
    isActive: worker.isActive,
    userId: worker.userId,
    role: worker.user?.role || "WORKER",
    createdAt: worker.createdAt.toISOString(),
    updatedAt: worker.updatedAt.toISOString(),
  }
}

export async function listWorkersController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { includeInactive } = request.query as { includeInactive?: string }
  const where = includeInactive === "true" ? {} : { isActive: true }

  const workers = await request.server.prisma.worker.findMany({
    where,
    orderBy: { name: "asc" },
    include: { user: { select: { role: true } } },
  })

  return reply.code(200).send({
    data: workers.map(serializeWorker),
  })
}

export async function createWorkerController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = createWorkerSchema.safeParse(request.body)
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные сотрудника",
      details: body.error.flatten(),
    })
  }

  const { name, phone, email, telegram, role, password } = body.data
  const defaultPassword = password || randomBytes(16).toString("base64url")

  // Create User account for worker if email provided
  let userId: string | undefined
  if (email) {
    const existingUser = await request.server.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    })
    if (!existingUser) {
      const passwordHash = await bcrypt.hash(defaultPassword, SALT_ROUNDS)
      const user = await request.server.prisma.user.create({
        data: {
          email,
          passwordHash,
          fullName: name,
          role: role || "WORKER",
        },
      })
      userId = user.id
    }
  }

  const worker = await request.server.prisma.worker.create({
    data: {
      name,
      phone,
      email,
      telegram: telegram || null,
      userId: userId ?? null,
    },
  })

  auditLog(request.log, {
    entity: "worker",
    entityId: worker.id,
    action: "create",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      name: { before: null, after: worker.name },
      phone: { before: null, after: worker.phone },
      email: { before: null, after: worker.email },
      telegram: { before: null, after: worker.telegram },
      userId: { before: null, after: userId ?? null },
    },
  }, request.server.prisma)

  return reply.code(201).send(serializeWorker(worker))
}

export async function updateWorkerController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = workerIdParamsSchema.safeParse(request.params)
  const body = updateWorkerSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID сотрудника",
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

  const existing = await request.server.prisma.worker.findUnique({
    where: { id: params.data.id },
    select: { id: true, name: true, phone: true, email: true, telegram: true, isActive: true, userId: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Сотрудник с ID '${params.data.id}' не найден`,
    })
  }

  // Handle password change separately — it goes to the User table
  const { password, ...workerData } = body.data
  if (password && existing.userId) {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
    await request.server.prisma.user.update({
      where: { id: existing.userId },
      data: { passwordHash },
    })
    // Revoke all refresh tokens for this user
    await request.server.prisma.refreshToken.updateMany({
      where: { userId: existing.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }

  const worker = await request.server.prisma.worker.update({
    where: { id: params.data.id },
    data: workerData,
  })

  const changes: Record<string, { before: unknown; after: unknown }> = {}
  if (body.data.name !== undefined) changes.name = { before: existing.name, after: body.data.name }
  if (body.data.phone !== undefined) changes.phone = { before: existing.phone, after: body.data.phone }
  if (body.data.email !== undefined) changes.email = { before: existing.email, after: body.data.email }
  if (body.data.telegram !== undefined) changes.telegram = { before: existing.telegram, after: body.data.telegram }
  if (body.data.isActive !== undefined) changes.isActive = { before: existing.isActive, after: body.data.isActive }

  if (Object.keys(changes).length > 0) {
    auditLog(request.log, {
      entity: "worker",
      entityId: params.data.id,
      action: "update",
      actorId: request.user?.sub,
    actorName: request.user?.fullName,
      changes,
    }, request.server.prisma)
  }

  return reply.code(200).send(serializeWorker(worker))
}

export async function deleteWorkerController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = workerIdParamsSchema.safeParse(request.params)
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID сотрудника",
      details: params.error.flatten(),
    })
  }

  const existing = await request.server.prisma.worker.findUnique({
    where: { id: params.data.id },
    select: { id: true, isActive: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Сотрудник с ID '${params.data.id}' не найден`,
    })
  }

  const worker = await request.server.prisma.worker.delete({
    where: { id: params.data.id },
  })

  auditLog(request.log, {
    entity: "worker",
    entityId: params.data.id,
    action: "delete",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      name: { before: worker.name, after: "DELETED" },
    },
  }, request.server.prisma)

  return reply.code(200).send(serializeWorker(worker))
}
