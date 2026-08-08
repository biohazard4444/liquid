import type { FastifyPluginAsync } from "fastify";
import { UserRole } from "@prisma/client";
import {
  getWorkerOrdersController,
  updateWorkerOrderStatusController,
  getWorkerStatsController,
} from "./worker.controller.js";

export const workerRoutes: FastifyPluginAsync = async (app) => {
  const workerOnly = {
    preHandler: [app.authenticate, app.requireRole([UserRole.WORKER])],
  };

  app.get("/orders", workerOnly, getWorkerOrdersController);
  app.patch("/orders/:id/status", workerOnly, updateWorkerOrderStatusController);
  app.get("/stats", workerOnly, getWorkerStatsController);
};
