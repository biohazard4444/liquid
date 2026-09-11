import cors from "@fastify/cors";
import compress from "@fastify/compress";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import sensible from "@fastify/sensible";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import fastify from "fastify";
import type { FastifyError } from "fastify";
import { config, corsOrigins, swaggerServerUrl } from "./config/env.js";
import { API_PREFIX } from "./config/constants.js";
import { prismaPlugin } from "./plugins/prisma.js";
import { apiRoutes } from "./routes/index.js";

import cookiePlugin from "./plugins/cookie.js";
import jwtPlugin from "./plugins/authenticate.js";

export async function buildApp() {
  const app = fastify({
    logger: {
      level: config.NODE_ENV === "development" ? "debug" : "info",
      redact: {
        paths: [
          "req.headers.authorization",
          "req.body.password",
          "req.body.passwordHash",
          "tokenHashPrefix",
        ],
        censor: "[REDACTED]",
      },
      transport:
        config.NODE_ENV === "development"
          ? {
              target: "pino-pretty",
              options: {
                colorize: true,
                translateTime: "SYS:standard"
              }
            }
          : undefined
    }
  });

  await app.register(helmet);
  await app.register(compress, { encodings: ["gzip", "br", "deflate"] });
  await app.register(cors, {
    origin: config.NODE_ENV === "development"
      ? (origin, callback) => {
          // Permit localhost and private LAN addresses while testing from a phone.
          if (!origin || /^http:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+):\d+$/.test(origin)) {
            callback(null, true);
            return;
          }
          callback(new Error("Origin is not allowed"), false);
        }
      : corsOrigins,
    credentials: true
  });
  await app.register(rateLimit, {
    max: config.RATE_LIMIT_MAX,
    timeWindow: config.RATE_LIMIT_WINDOW_MS,
    errorResponseBuilder: (_request, context) => ({
      statusCode: 429,
      error: "Too Many Requests",
      message: `Rate limit exceeded, retry in ${Math.ceil(context.ttl / 1000)} seconds`
    })
  });
  await app.register(sensible);

  // Регистрация базы данных
  await app.register(prismaPlugin);

  // Регистрация глобальных плагинов авторизации (строго ДО роутов)
  await app.register(cookiePlugin);
  await app.register(jwtPlugin);

  // Swagger — только в development
  if (config.NODE_ENV === "development") {
    await app.register(swagger, {
      openapi: {
        openapi: "3.0.0",
        info: { title: "Liquid API", version: "0.1.0" },
        servers: [{ url: swaggerServerUrl }],
        components: {
          securitySchemes: {
            bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
          },
        },
      },
    });

    await app.register(swaggerUi, { routePrefix: "/docs" });
  }

  await app.register(apiRoutes, { prefix: API_PREFIX });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    request.log.error({ error }, "Unhandled request error");

    // Zod validation errors from @fastify/sensible or manual throws
    if (error.validation) {
      return reply.code(400).send({
        statusCode: 400,
        error: "Validation Error",
        message: "Ошибка валидации запроса",
        details: error.validation,
      });
    }

    const statusCode = error.statusCode && error.statusCode >= 400 ? error.statusCode : 500;

    reply.code(statusCode).send({
      statusCode,
      error: statusCode >= 500 ? "Internal Server Error" : error.name,
      message: statusCode >= 500 ? "Unexpected server error" : error.message
    });
  });

  app.setNotFoundHandler((request, reply) => {
    reply.notFound("Route not found");
  });

  return app;
}
