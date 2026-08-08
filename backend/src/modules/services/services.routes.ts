import type { FastifyPluginAsync } from "fastify";
import {
  getPublicServiceBySlugController,
  listPublicServicesController
} from "./services.controller.js";

export const publicServicesRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", listPublicServicesController);
  app.get("/:slug", getPublicServiceBySlugController);
};
