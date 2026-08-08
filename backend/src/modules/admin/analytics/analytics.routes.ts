import type { FastifyPluginAsync } from "fastify";
import { UserRole } from "@prisma/client";
import { getAnalyticsController } from "./analytics.controller.js";

export const adminAnalyticsRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    "/",
    {
      preHandler: [app.authenticate, app.requireRole([UserRole.ADMIN])],
    },
    getAnalyticsController,
  );
};
