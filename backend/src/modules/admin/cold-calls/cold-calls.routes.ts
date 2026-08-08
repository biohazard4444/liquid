import type { FastifyPluginAsync } from "fastify";
import { UserRole } from "@prisma/client";
import {
  listColdCallsController,
  getColdCallController,
  createColdCallController,
  updateColdCallController,
  updateColdCallStatusController,
  createColdCallNoteController,
  importColdCallsController,
  getColdCallStatsController,
} from "./cold-calls.controller.js";

export const adminColdCallRoutes: FastifyPluginAsync = async (app) => {
  const adminAuth = {
    preHandler: [app.authenticate, app.requireRole([UserRole.ADMIN, UserRole.MANAGER])],
  };

  // ─── List, Stats & Get ─────────────────────────────────────────────────────

  app.get("/", adminAuth, listColdCallsController);
  app.get("/stats", adminAuth, getColdCallStatsController);
  app.get("/:id", adminAuth, getColdCallController);

  // ─── Create & Import ──────────────────────────────────────────────────────

  app.post("/", adminAuth, createColdCallController);
  app.post("/import", adminAuth, importColdCallsController);

  // ─── Update ───────────────────────────────────────────────────────────────

  app.patch("/:id", adminAuth, updateColdCallController);
  app.patch("/:id/status", adminAuth, updateColdCallStatusController);

  // ─── Notes ────────────────────────────────────────────────────────────────

  app.post("/:id/notes", adminAuth, createColdCallNoteController);
};
