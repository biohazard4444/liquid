import { z } from "zod";

/**
 * POST /api/v1/auth/login — request body schema.
 *
 * Validated in the controller via `safeParse` rather than as a Fastify
 * JSON-schema so we keep the same Zod-first pattern used throughout Phase 2.
 *
 * Both fields are trimmed/coerced before validation:
 * - email is lowercased for case-insensitive matching
 * - password is validated for sane length bounds
 */
export const loginBodySchema = z.object({
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Must be a valid email address"),

  password: z
    .string({ required_error: "Password is required" })
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password must not exceed 100 characters"),
});

