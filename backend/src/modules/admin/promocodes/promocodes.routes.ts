import type { FastifyPluginAsync } from "fastify";
import { UserRole } from "@prisma/client";
import {
  listPromoCodesController,
  createPromoCodeController,
  updatePromoCodeController,
  deletePromoCodeController,
  validatePromoCodeController,
} from "./promocodes.controller.js";

export const adminPromoCodeRoutes: FastifyPluginAsync = async (app) => {
  const adminOrManager = {
    preHandler: [app.authenticate, app.requireRole([UserRole.ADMIN, UserRole.MANAGER])],
  };

  app.get("/", adminOrManager, listPromoCodesController);
  app.post("/", adminOrManager, createPromoCodeController);
  app.patch("/:id", adminOrManager, updatePromoCodeController);
  app.delete("/:id", adminOrManager, deletePromoCodeController);
};

export const publicPromoCodeRoutes: FastifyPluginAsync = async (app) => {
  app.post("/validate", validatePromoCodeController);
};
