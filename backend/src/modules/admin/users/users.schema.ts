import { z } from "zod";

const userRoleEnum = z.enum(["ADMIN", "MANAGER", "WORKER"]);

export const createUserSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(6).max(100),
  fullName: z.string().trim().min(1).max(120),
  role: userRoleEnum.default("MANAGER"),
  // Note: Role escalation is prevented at controller level —
  // MANAGER cannot create ADMIN users
});

export const updateUserSchema = z.object({
  email: z.string().email().trim().toLowerCase().optional(),
  fullName: z.string().trim().min(1).max(120).optional(),
  role: userRoleEnum.optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(6).max(100).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "Необходимо указать хотя бы одно поле" }
);

export const userIdParamsSchema = z.object({
  id: z.string().uuid("ID пользователя должен быть валидным UUID"),
});

