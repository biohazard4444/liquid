import { z } from "zod";

const emptyStringToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

export const createServiceSchema = z.object({
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  title: z.string().trim().min(1).max(160),
  summary: z.string().trim().min(1).max(500),
  description: z.string().trim().max(5000).optional(),
  basePrice: z.coerce.number().positive().max(1_000_000),
  currency: z.string().trim().length(3).default("RUB"),
  durationMinutes: z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().positive().max(10080).optional()
  ),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
  pricingRules: z.record(z.unknown()).optional(),
});

export const updateServiceSchema = z.object({
  slug: z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens").optional(),
  title: z.string().trim().min(1).max(160).optional(),
  summary: z.string().trim().min(1).max(500).optional(),
  description: z.string().trim().max(5000).optional(),
  basePrice: z.coerce.number().positive().max(1_000_000).optional(),
  currency: z.string().trim().length(3).optional(),
  durationMinutes: z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().positive().max(10080).optional()
  ),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  pricingRules: z.record(z.unknown()).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "Необходимо указать хотя бы одно поле" }
);

export const serviceIdParamsSchema = z.object({
  id: z.string().uuid("ID услуги должен быть валидным UUID"),
});

export const createTierSchema = z.object({
  label: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional(),
  price: z.coerce.number().positive().max(1_000_000),
  unit: z.string().trim().min(1).max(20),
  minValue: z.coerce.number().int().positive().optional(),
  maxValue: z.coerce.number().int().positive().optional(),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const updateTierSchema = z.object({
  label: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  price: z.coerce.number().positive().max(1_000_000).optional(),
  unit: z.string().trim().min(1).max(20).optional(),
  minValue: z.coerce.number().int().positive().optional(),
  maxValue: z.coerce.number().int().positive().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "Необходимо указать хотя бы одно поле" }
);

export const tierIdParamsSchema = z.object({
  id: z.string().uuid("ID тарифа должен быть валидным UUID"),
});
