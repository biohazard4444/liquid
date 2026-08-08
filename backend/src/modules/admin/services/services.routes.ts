import type { FastifyPluginAsync } from "fastify";
import { UserRole } from "@prisma/client";
import {
  createServiceController,
  listServicesController,
  getServiceController,
  updateServiceController,
  deleteServiceController,
  createTierController,
  listTiersController,
  updateTierController,
  deleteTierController,
} from "./services.controller.js";

export const adminServicesRoutes: FastifyPluginAsync = async (app) => {
  const adminAuth = {
    preHandler: [app.authenticate, app.requireRole([UserRole.ADMIN])],
  };

  // ─── Service CRUD ───────────────────────────────────────────────────────────

  app.post("/", adminAuth, createServiceController);
  app.get("/", adminAuth, listServicesController);
  app.get("/:id", adminAuth, getServiceController);
  app.patch("/:id", adminAuth, updateServiceController);
  app.delete("/:id", adminAuth, deleteServiceController);

  // ─── Pricing Tier CRUD (nested under /:id/tiers) ────────────────────────────

  app.post("/:id/tiers", adminAuth, createTierController);
  app.get("/:id/tiers", adminAuth, listTiersController);
  app.patch("/:serviceId/tiers/:id", adminAuth, updateTierController);
  app.delete("/:serviceId/tiers/:id", adminAuth, deleteTierController);
};
