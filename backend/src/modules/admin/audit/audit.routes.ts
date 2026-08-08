import type { FastifyPluginAsync } from "fastify";
import { UserRole } from "@prisma/client";
import { listAuditLogsController } from "./audit.controller.js";

export const adminAuditRoutes: FastifyPluginAsync = async (app) => {
  const adminOrManager = {
    preHandler: [app.authenticate, app.requireRole([UserRole.ADMIN, UserRole.MANAGER])],
  };

  app.get("/", adminOrManager, listAuditLogsController);
};
