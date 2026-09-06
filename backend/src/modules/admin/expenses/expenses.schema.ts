import { z } from "zod";

const expenseCategoryEnum = z.enum([
  "WORKER_WAGE", "MATERIALS", "TRANSPORT", "RENT", "PROMO_COMMISSION", "OTHER",
]);

export const createExpenseSchema = z.object({
  category: expenseCategoryEnum,
  amount: z.number().positive("Amount must be positive").max(99999999),
  currency: z.string().max(5).default("RUB"),
  description: z.string().trim().min(1).max(500),
  date: z.string(),
  orderId: z.string().uuid().optional(),
  workerId: z.string().uuid().optional(),
});

export const updateExpenseSchema = z.object({
  category: expenseCategoryEnum.optional(),
  amount: z.number().positive().max(99999999).optional(),
  currency: z.string().max(5).optional(),
  description: z.string().trim().min(1).max(500).optional(),
  date: z.string().optional(),
  orderId: z.string().uuid().nullable().optional(),
  workerId: z.string().uuid().nullable().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "Необходимо указать хотя бы одно поле" },
);

export const expenseIdParamsSchema = z.object({
  id: z.string().uuid("ID расхода должен быть валидным UUID"),
});

export const expenseFiltersSchema = z.object({
  category: expenseCategoryEnum.optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const financeSummarySchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
});
