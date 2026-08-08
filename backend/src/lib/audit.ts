import type { FastifyBaseLogger } from "fastify";
import type { PrismaClient, Prisma } from "@prisma/client";

interface AuditEvent {
  entity: string;
  entityId: string;
  action: string;
  actorId?: string;
  actorName?: string;
  changes?: Record<string, { before: unknown; after: unknown }>;
  meta?: Record<string, unknown>;
}

export function auditLog(logger: FastifyBaseLogger, event: AuditEvent, prisma: PrismaClient): void {
  const { entity, entityId, action, actorId, actorName, changes, meta } = event;

  logger.info(
    {
      audit: true,
      entity,
      entityId,
      action,
      actorId,
      changes,
      ...meta,
    },
    `[audit] ${action} ${entity}:${entityId}`
  );

  // Fire-and-forget: write to audit_logs table
  prisma.auditLog.create({
    data: {
      entityType: entity,
      entityId,
      action,
      actorId: actorId ?? null,
      actorName: actorName ?? null,
      changes: (changes as Prisma.InputJsonValue) ?? undefined,
      meta: (meta as Prisma.InputJsonValue) ?? undefined,
    },
  }).catch((err) => {
    logger.warn({ err, entity, entityId, action }, "Failed to write audit log to database");
  });
}
