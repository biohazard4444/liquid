import { z } from "zod";

export const createPromoCodeSchema = z.object({
  code: z.string().trim().min(3).max(30).regex(/^[A-Za-z0-9]+$/, "Только латинские буквы и цифры"),
  description: z.string().trim().max(200).optional(),
  discountType: z.enum(["fixed", "percent"]).default("fixed"),
  discountValue: z.coerce.number().min(1).max(100000),
  commissionType: z.enum(["fixed", "percent"]).default("fixed"),
  commissionValue: z.coerce.number().min(0).max(100000),
  maxUses: z.coerce.number().int().positive().max(100000).optional(),
  expiresAt: z.string().datetime().optional(),
});

export type CreatePromoCodeInput = z.infer<typeof createPromoCodeSchema>;

export const updatePromoCodeSchema = z.object({
  code: z.string().trim().min(3).max(30).regex(/^[A-Za-z0-9]+$/).optional(),
  description: z.string().trim().max(200).optional().nullable(),
  discountType: z.enum(["fixed", "percent"]).optional(),
  discountValue: z.coerce.number().min(1).max(100000).optional(),
  commissionType: z.enum(["fixed", "percent"]).optional(),
  commissionValue: z.coerce.number().min(0).max(100000).optional(),
  maxUses: z.coerce.number().int().positive().max(100000).optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  isActive: z.boolean().optional(),
});

export type UpdatePromoCodeInput = z.infer<typeof updatePromoCodeSchema>;

export const promoCodeIdParamsSchema = z.object({
  id: z.string().uuid(),
});
