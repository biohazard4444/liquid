import { PrismaClient } from "@prisma/client";

/**
 * Singleton PrismaClient instance for the service layer.
 *
 * Controllers use `request.server.prisma` (injected via the Fastify plugin
 * in `src/plugins/prisma.ts`).  Service-layer modules that are invoked
 * outside a request context (or need a standalone client) import this module.
 *
 * During development (tsx watch / hot-reload) the singleton is stored on
 * `globalThis` so the PrismaClient is not duplicated on every HMR cycle.
 */

const globalForPrisma = globalThis as unknown as {
  __liquidPrisma: PrismaClient | undefined;
};

export const prisma: PrismaClient =
  globalForPrisma.__liquidPrisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["warn", "error"]
        : ["warn", "error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__liquidPrisma = prisma;
}
