import type { FastifyReply, FastifyRequest } from "fastify";
import type { Prisma } from "@prisma/client";
import { listAuditLogsQuerySchema } from "./audit.schema.js";

function serializeAuditLog(log: {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actorId: string | null;
  actorName: string | null;
  changes: unknown;
  meta: unknown;
  createdAt: Date;
}) {
  return {
    id: log.id,
    entityType: log.entityType,
    entityId: log.entityId,
    action: log.action,
    actorId: log.actorId,
    actorName: log.actorName,
    changes: log.changes,
    meta: log.meta,
    createdAt: log.createdAt.toISOString(),
  };
}

export async function listAuditLogsController(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const query = listAuditLogsQuerySchema.safeParse(request.query);

  if (!query.success) {
    return reply.code(400).send({
      statusCode: 400,
      error: "Bad Request",
      message: "Неверные параметры запроса",
      details: query.error.flatten(),
    });
  }

  const { entityType, entityId, actorId, action, from, to, page, limit } = query.data;
  const offset = (page - 1) * limit;

  const where: Prisma.AuditLogWhereInput = {};

  if (entityType) where.entityType = entityType;
  if (entityId) where.entityId = entityId;
  if (actorId) where.actorId = actorId;
  if (action) where.action = action;

  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  const [logs, total] = await request.server.prisma.$transaction([
    request.server.prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: offset,
      take: limit,
    }),
    request.server.prisma.auditLog.count({ where }),
  ]);

  return reply.code(200).send({
    data: logs.map(serializeAuditLog),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}
