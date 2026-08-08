import type { FastifyPluginAsync } from "fastify";
import { UserRole } from "@prisma/client";
import {
  listOrdersController,
  getOrderController,
  updateOrderController,
  updateOrderStatusController,
  deleteOrderController,
  createAdminOrderController,
  processOrderController,
  updateOrderFullController,
  assignWorkersController,
} from "./orders.controller.js";

export const adminOrdersRoutes: FastifyPluginAsync = async (app) => {
  const adminOrManager = {
    preHandler: [app.authenticate, app.requireRole([UserRole.ADMIN, UserRole.MANAGER])],
  };

  app.get("/", adminOrManager, listOrdersController);
  app.post("/", adminOrManager, createAdminOrderController);
  app.get("/:id", adminOrManager, getOrderController);
  app.patch("/:id", adminOrManager, updateOrderController);
  app.patch("/:id/status", adminOrManager, updateOrderStatusController);
  app.patch("/:id/full", adminOrManager, updateOrderFullController);
  app.post("/:id/process", adminOrManager, processOrderController);
  app.post("/:id/assign", adminOrManager, assignWorkersController);
  app.delete("/:id", adminOrManager, deleteOrderController);
};
