import { z } from "zod";

export const createWorkerSchema = z.object({
  name: z.string().trim().min(2, "Имя должно содержать минимум 2 символа").max(120),
  phone: z.string().trim().min(5).max(30).optional(),
  email: z.string().email().trim().toLowerCase().optional(),
  telegram: z.string().trim().max(64).optional(),
  role: z.enum(["WORKER", "ADMIN", "MANAGER"]).default("WORKER"),
  password: z.string().min(6).max(100).optional(),
});

export const updateWorkerSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(5).max(30).optional(),
  email: z.string().email().trim().toLowerCase().optional(),
  telegram: z.string().trim().max(64).optional().nullable(),
  isActive: z.boolean().optional(),
  password: z.string().min(6).max(100).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "Необходимо указать хотя бы одно поле" }
);

export const workerIdParamsSchema = z.object({
  id: z.string().uuid("ID сотрудника должен быть валидным UUID"),
});
