import type { FastifyPluginAsync } from "fastify";
import { config } from "../../config/env.js";
import {
  createPublicOrderController,
  getPublicOrderController,
  rateOrderController
} from "./orders.controller.js";

export const publicOrdersRoutes: FastifyPluginAsync = async (app) => {
  app.post(
    "/",
    {
      config: {
        rateLimit: config.NODE_ENV === "test"
          ? false
          : {
              max: 5,
              timeWindow: "1 minute"
            }
      }
    },
    createPublicOrderController
  );

  app.get(
    "/:id",
    {
      config: {
        rateLimit: config.NODE_ENV === "test"
          ? false
          : {
              max: 30,
              timeWindow: "1 minute"
            }
      }
    },
    getPublicOrderController
  );

  app.patch(
    "/:id/rate",
    {
      config: {
        rateLimit: config.NODE_ENV === "test"
          ? false
          : {
              max: 5,
              timeWindow: "1 minute"
            }
      }
    },
    rateOrderController
  );
};
