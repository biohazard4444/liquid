import type { FastifyPluginAsync } from "fastify";
import { UserRole } from "@prisma/client";
import {
  listWorkersController,
  createWorkerController,
  updateWorkerController,
  deleteWorkerController,
} from "./workers.controller.js";

export const adminWorkerRoutes: FastifyPluginAsync = async (app) => {
  const adminOrManager = {
    preHandler: [app.authenticate, app.requireRole([UserRole.ADMIN, UserRole.MANAGER])],
  };

  app.get("/", adminOrManager, listWorkersController);
  app.post("/", adminOrManager, createWorkerController);
  app.patch("/:id", adminOrManager, updateWorkerController);
  app.delete("/:id", adminOrManager, deleteWorkerController);
};
