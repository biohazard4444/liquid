import type { FastifyPluginAsync } from "fastify";
import { UserRole } from "@prisma/client";
import {
  listExpensesController,
  createExpenseController,
  updateExpenseController,
  deleteExpenseController,
  financeSummaryController,
} from "./expenses.controller.js";

export const adminExpensesRoutes: FastifyPluginAsync = async (app) => {
  const adminOnly = {
    preHandler: [app.authenticate, app.requireRole([UserRole.ADMIN])],
  };

  app.get("/summary", adminOnly, financeSummaryController);
  app.get("/", adminOnly, listExpensesController);
  app.post("/", adminOnly, createExpenseController);
  app.patch("/:id", adminOnly, updateExpenseController);
  app.delete("/:id", adminOnly, deleteExpenseController);
};
