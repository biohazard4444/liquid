import { z } from "zod";

const orderStatusEnum = z.enum([
  "NEW",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);

const callStatusEnum = z.enum([
  "NOT_CONTACTED",
  "NOT_REACHED",
  "CONFIRMED",
  "CANCELLED_CLIENT",
  "IN_PROGRESS",
]);

const callProcessStatusEnum = z.enum([
  "NEW",
  "CALLBACK",
  "DECLINED",
  "ACCEPTED",
]);

const orderSourceEnum = z.enum(["website", "bot", "phone"]);

const datetimeRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?:[+-]\d{2}:\d{2})?$/;

export const listOrdersQuerySchema = z.object({
  status: orderStatusEnum.optional(),
  callStatus: callStatusEnum.optional(),
  callProcessStatus: callProcessStatusEnum.optional(),
  source: orderSourceEnum.optional(),
  workerId: z.string().uuid().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  sort: z.string().optional().default("createdAt:desc"),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const orderIdParamsSchema = z.object({
  id: z.string().uuid("ID заказа должен быть валидным UUID"),
});

export const updateOrderSchema = z.object({
  managerNotes: z.string().trim().max(5000).optional(),
  assignedToId: z.string().uuid().optional(),
  quotedPrice: z.coerce.number().positive().max(1_000_000).optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "Необходимо указать хотя бы одно поле" }
);

export const updateOrderStatusSchema = z.object({
  status: orderStatusEnum.optional(),
  callStatus: callStatusEnum.optional(),
}).refine(
  (data) => data.status !== undefined || data.callStatus !== undefined,
  { message: "Необходимо указать статус или callStatus" }
);

export const createAdminOrderSchema = z.object({
  serviceSlug: z.string().min(1, "Service slug is required"),
  customerName: z.string().trim().min(1, "Customer name is required").max(120),
  customerPhone: z.string().trim().min(5, "Phone is too short").max(30),
  customerEmail: z.string().email().optional().or(z.literal("")).transform(v => v || undefined),
  telegramUsername: z.string().trim().max(64).optional().or(z.literal("")).transform(v => v || undefined),
  scheduledStart: z.string().regex(datetimeRegex, "Формат: YYYY-MM-DDTHH:MM").optional(),
  scheduledEnd: z.string().optional(),
  timezone: z.string().default("UTC"),
  slotOverride: z.boolean().optional().default(false),
  propertyType: z.string().max(60).optional(),
  areaValue: z.coerce.number().int().min(1).max(100_000).optional(),
  rooms: z.coerce.number().int().min(1).max(50).optional(),
  bathrooms: z.coerce.number().int().min(1).max(20).optional(),
  addressLine1: z.string().max(255).optional(),
  addressLine2: z.string().max(255).optional(),
  city: z.string().max(80).optional(),
  addons: z.array(z.object({ slug: z.string(), qty: z.coerce.number().int().positive() })).optional(),
  comment: z.string().max(500).optional(),
  quotedPrice: z.coerce.number().min(0).max(1_000_000).optional(),
  managerNotes: z.string().max(5000).optional(),
  promoCode: z.string().trim().max(30).optional(),
});

export const processOrderSchema = z.object({
  result: z.enum(["CALLBACK", "DECLINED", "ACCEPTED"]),
  nextFollowUpAt: z.string().regex(datetimeRegex, "Формат: YYYY-MM-DDTHH:MM").optional(),
  assignedWorkers: z.array(z.object({
    workerId: z.string().uuid(),
    payType: z.enum(["fixed", "percent"]).default("fixed"),
    payValue: z.coerce.number().min(0).max(10_000_000).default(0),
  })).min(1).max(10).optional(),
  teamBudget: z.coerce.number().min(0).max(10_000_000).optional(),
  quotedPrice: z.coerce.number().min(0).max(1_000_000).optional(),
  managerNotes: z.string().max(5000).optional(),
  cancelReason: z.string().max(1000).optional(),
}).refine(
  (data) => {
    if (data.result === "CALLBACK") return !!data.nextFollowUpAt;
    return true;
  },
  { message: "Поле nextFollowUpAt обязательно при результате CALLBACK", path: ["nextFollowUpAt"] }
);

export const updateOrderFullSchema = z.object({
  customerName: z.string().trim().min(1).max(120).optional(),
  customerPhone: z.string().trim().min(5).max(30).optional(),
  customerEmail: z.string().optional().or(z.literal("")).transform(v => v || undefined),
  telegramUsername: z.string().trim().max(64).optional().or(z.literal("")).transform(v => v || undefined),
  scheduledStart: z.string().regex(datetimeRegex, "Формат: YYYY-MM-DDTHH:MM").optional(),
  scheduledEnd: z.string().optional(),
  propertyType: z.string().max(60).optional(),
  areaValue: z.coerce.number().int().min(1).max(100_000).optional(),
  rooms: z.coerce.number().int().min(1).max(50).optional(),
  bathrooms: z.coerce.number().int().min(1).max(20).optional(),
  addressLine1: z.string().max(255).optional().or(z.literal("")).transform(v => v || undefined),
  addressLine2: z.string().max(255).optional().or(z.literal("")).transform(v => v || undefined),
  city: z.string().max(80).optional().or(z.literal("")).transform(v => v || undefined),
  serviceSlug: z.string().min(1).optional(),
  addons: z.array(z.object({ slug: z.string(), qty: z.coerce.number().int().positive() })).optional(),
  comment: z.string().max(500).optional().or(z.literal("")).transform(v => v || undefined),
  quotedPrice: z.coerce.number().min(0).max(1_000_000).optional(),
  managerNotes: z.string().max(5000).optional(),
  source: orderSourceEnum.optional(),
  sourceDetail: z.string().max(120).optional().or(z.literal("")).transform(v => v || undefined),
  cancelReason: z.string().max(1000).optional().or(z.literal("")).transform(v => v || undefined),
  reviewRating: z.coerce.number().int().min(1).max(5).optional().nullable(),
  reviewComment: z.string().max(2000).optional().or(z.literal("")).transform(v => v || undefined),
  cleaningStartedAt: z.string().regex(datetimeRegex, "Формат: YYYY-MM-DDTHH:MM").optional().or(z.literal("")).transform(v => v || undefined),
  cleaningFinishedAt: z.string().regex(datetimeRegex, "Формат: YYYY-MM-DDTHH:MM").optional().or(z.literal("")).transform(v => v || undefined),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "Необходимо указать хотя бы одно поле" }
);

export const assignWorkersSchema = z.object({
  workerIds: z.array(z.string().uuid()).min(1, "Необходим хотя бы один работник").max(10),
  teamBudget: z.coerce.number().min(0).max(10_000_000).optional(),
  workerPay: z.array(z.object({
    workerId: z.string().uuid(),
    payType: z.enum(["fixed", "percent"]).default("fixed"),
    payValue: z.coerce.number().min(0).max(10_000_000).default(0),
  })).optional(),
});

