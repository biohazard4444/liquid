import type { FastifyPluginAsync } from "fastify";
import {
  getVapidKeyHandler,
  subscribeHandler,
  unsubscribeHandler,
} from "./push.controller.js";

export const pushRoutes: FastifyPluginAsync = async (app) => {
  // Public — returns VAPID public key for client-side subscription
  app.get("/vapid-key", getVapidKeyHandler);

  // Authenticated — subscribe/unsubscribe
  app.post("/subscribe", { preHandler: [app.authenticate] }, subscribeHandler);
  app.post("/unsubscribe", { preHandler: [app.authenticate] }, unsubscribeHandler);
};
