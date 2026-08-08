import type { FastifyPluginAsync } from "fastify";
import { config } from "../../config/env.js";
import {
  loginHandler,
  logoutHandler,
  refreshHandler,
} from "./auth.controller.js";

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post("/login", {
    config: {
      rateLimit: config.NODE_ENV === "test"
        ? false
        : {
            max: 3,
            timeWindow: "1 minute"
          }
    }
  }, loginHandler);
  app.post("/refresh", {
    config: {
      rateLimit: config.NODE_ENV === "test"
        ? false
        : {
            max: 20,
            timeWindow: "1 minute"
          }
    }
  }, refreshHandler);
  app.post("/logout", logoutHandler);
};