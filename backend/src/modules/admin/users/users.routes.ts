import type { FastifyPluginAsync } from "fastify";
import { UserRole } from "@prisma/client";
import {
  listUsersController,
  createUserController,
  updateUserController,
  deleteUserController,
} from "./users.controller.js";

export const adminUserRoutes: FastifyPluginAsync = async (app) => {
  const adminOnly = {
    preHandler: [app.authenticate, app.requireRole([UserRole.ADMIN])],
  };

  app.get("/", adminOnly, listUsersController);
  app.post("/", adminOnly, createUserController);
  app.patch("/:id", adminOnly, updateUserController);
  app.delete("/:id", adminOnly, deleteUserController);
};
