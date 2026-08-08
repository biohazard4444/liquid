import type { FastifyPluginAsync } from "fastify";
import { getSlotsController } from "./slots.controller.js";

export const slotsRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", getSlotsController);
};
