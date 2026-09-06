import "dotenv/config";
import { z } from "zod";
import { REFRESH_TOKEN_TTL_MS } from "./constants.js";

const baseSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("127.0.0.1"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(200),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  REFRESH_TOKEN_TTL_MS: z.coerce.number().int().positive().default(REFRESH_TOKEN_TTL_MS),
  SWAGGER_SERVER_URL: z.string().optional(),
  VAPID_PUBLIC_KEY: z.string().min(1),
  VAPID_PRIVATE_KEY: z.string().min(1),
  VAPID_SUBJECT: z.string().default("mailto:admin@liquid-clean.ru"),
});

const envSchema = baseSchema.refine(
  (data) => data.NODE_ENV !== "production" || data.CORS_ORIGIN.length > 0,
  { message: "CORS_ORIGIN must be set in production", path: ["CORS_ORIGIN"] }
);

export const config = envSchema.parse(process.env);

export const corsOrigins = config.CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const swaggerServerUrl = config.SWAGGER_SERVER_URL ?? `http://localhost:${config.PORT}`;
