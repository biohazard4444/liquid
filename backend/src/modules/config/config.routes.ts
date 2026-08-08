import type { FastifyPluginAsync } from "fastify";
import { ADDON_PRICES, MIN_ORDER_PRICE } from "../../../../shared/pricing.js";

export const configRoutes: FastifyPluginAsync = async (app) => {
  app.get("/pricing", async (_request, reply) => {
    return reply.code(200).send({
      minOrderPrice: MIN_ORDER_PRICE,
      addonPrices: ADDON_PRICES,
    });
  });
};
