import type { FastifyReply, FastifyRequest } from "fastify"
import bcrypt from "bcryptjs"
import { auditLog } from "../../../lib/audit.js"
import { SALT_ROUNDS } from "../../../config/crypto.js"
import {
  createUserSchema,
  updateUserSchema,
  userIdParamsSchema,
} from "./users.schema.js"

function serializeUser(user: {
  id: string
  email: string
  fullName: string
  role: string
  isActive: boolean
  lastLoginAt: Date | null
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  }
}

export async function listUsersController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const users = await request.server.prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true, email: true, fullName: true, role: true,
      isActive: true, lastLoginAt: true, createdAt: true, updatedAt: true,
    },
  })

  return reply.code(200).send({
    data: users.map(serializeUser),
  })
}

export async function createUserController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = createUserSchema.safeParse(request.body)
  if (!body.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные данные пользователя",
      details: body.error.flatten(),
    })
  }

  const { email, password, fullName, role } = body.data

  // Check email uniqueness
  const existing = await request.server.prisma.user.findUnique({
    where: { email },
    select: { id: true },
  })
  if (existing) {
    return reply.code(409).send({
      statusCode: 409,
      error: "Conflict",
      message: `User with email '${email}' already exists`,
    })
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
  const user = await request.server.prisma.user.create({
    data: { email, passwordHash, fullName, role },
  })

  // Auto-create Worker record when role is WORKER so the worker picker can find them
  if (role === "WORKER") {
    try {
      await request.server.prisma.worker.create({
        data: { name: fullName, email, userId: user.id },
      })
    } catch (err) {
      request.log.warn({ err }, "Failed to create worker profile for new user")
    }
  }

  auditLog(request.log, {
    entity: "user",
    entityId: user.id,
    action: "create",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      email: { before: null, after: user.email },
      role: { before: null, after: user.role },
    },
  }, request.server.prisma)

  return reply.code(201).send(serializeUser(user))
}

export async function updateUserController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = userIdParamsSchema.safeParse(request.params)
  const body = updateUserSchema.safeParse(request.body)

  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID пользователя",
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

  const existing = await request.server.prisma.user.findUnique({
    where: { id: params.data.id },
    select: { id: true, email: true, fullName: true, role: true, isActive: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Пользователь с ID '${params.data.id}' не найден`,
    })
  }

  const updateData: Record<string, unknown> = {}
  if (body.data.email) updateData.email = body.data.email
  if (body.data.fullName) updateData.fullName = body.data.fullName
  if (body.data.role) updateData.role = body.data.role
  if (body.data.isActive !== undefined) updateData.isActive = body.data.isActive
  if (body.data.password) updateData.passwordHash = await bcrypt.hash(body.data.password, SALT_ROUNDS)

  const user = await request.server.prisma.user.update({
    where: { id: params.data.id },
    data: updateData,
  })

  // Revoke all refresh tokens when password changes
  if (body.data.password) {
    await request.server.prisma.refreshToken.updateMany({
      where: { userId: params.data.id, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }

  // Sync Worker record when role changes
  if (body.data.role && body.data.role !== existing.role) {
    if (body.data.role === "WORKER") {
      // Role changed TO WORKER — create Worker record if missing
      const existingWorker = await request.server.prisma.worker.findUnique({ where: { userId: user.id } })
      if (!existingWorker) {
        await request.server.prisma.worker.create({
          data: { name: user.fullName, email: user.email, userId: user.id },
        })
      }
    } else if (existing.role === "WORKER") {
      // Role changed FROM WORKER — deactivate Worker record
      const existingWorker = await request.server.prisma.worker.findUnique({ where: { userId: user.id } })
      if (existingWorker) {
        await request.server.prisma.worker.update({
          where: { id: existingWorker.id },
          data: { isActive: false },
        })
      }
    }
  }

  const changes: Record<string, { before: unknown; after: unknown }> = {}
  if (body.data.email) changes.email = { before: existing.email, after: user.email }
  if (body.data.fullName) changes.fullName = { before: existing.fullName, after: user.fullName }
  if (body.data.role) changes.role = { before: existing.role, after: user.role }
  if (body.data.isActive !== undefined) changes.isActive = { before: existing.isActive, after: user.isActive }

  if (Object.keys(changes).length > 0) {
    auditLog(request.log, {
      entity: "user",
      entityId: params.data.id,
      action: "update",
      actorId: request.user?.sub,
    actorName: request.user?.fullName,
      changes,
    }, request.server.prisma)
  }

  return reply.code(200).send(serializeUser(user))
}

export async function deleteUserController(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const params = userIdParamsSchema.safeParse(request.params)
  if (!params.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверный ID пользователя",
      details: params.error.flatten(),
    })
  }

  const existing = await request.server.prisma.user.findUnique({
    where: { id: params.data.id },
    select: { id: true, isActive: true, role: true },
  })

  if (!existing) {
    return reply.code(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Пользователь с ID '${params.data.id}' не найден`,
    })
  }

  // Delete associated Worker record if role is WORKER
  if (existing.role === "WORKER") {
    await request.server.prisma.worker.deleteMany({ where: { userId: params.data.id } })
  }

  const user = await request.server.prisma.user.delete({
    where: { id: params.data.id },
  })

  auditLog(request.log, {
    entity: "user",
    entityId: params.data.id,
    action: "delete",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: { email: { before: user.email, after: "DELETED" } },
  }, request.server.prisma)

  return reply.code(200).send(serializeUser(user))
}
