import { z } from "zod";

const emptyStringToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalTrimmedString = (maxLength: number) =>
  z.preprocess(
    emptyStringToUndefined,
    z.string().trim().min(1).max(maxLength).optional()
  );

const optionalEmail = z.preprocess(
  emptyStringToUndefined,
  z.string().trim().email().optional()
);

// NOTE: ColdCall.status uses different enum values than Order.callStatus.
// ColdCall = dedicated cold lead tracking (DECLINED, SUCCESSFUL, CALL_BACK)
// Order.callStatus = call outcome for an existing order (NOT_REACHED, CONFIRMED, CANCELLED_CLIENT)
// These are intentionally different domain concepts.
const coldLeadStatusEnum = z.enum([
  "NOT_CONTACTED",
  "IN_PROGRESS",
  "DECLINED",
  "SUCCESSFUL",
  "CALL_BACK",
]);

// ─── Query: List Cold Calls ─────────────────────────────────────────────────

export const listColdCallsQuerySchema = z.object({
  status: coldLeadStatusEnum.optional(),
  assignedTo: z.string().uuid().optional(),
  nextFollowUpFrom: z.string().optional(),
  nextFollowUpTo: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ─── Params ─────────────────────────────────────────────────────────────────

export const coldCallIdParamsSchema = z.object({
  id: z.string().uuid("ID холодного звонка должен быть валидным UUID"),
});

// ─── Body: Create Cold Call ─────────────────────────────────────────────────

export const createColdCallSchema = z.object({
  source: optionalTrimmedString(100),
  sourceRef: optionalTrimmedString(200),
  companyName: optionalTrimmedString(200),
  contactName: optionalTrimmedString(200),
  phone: z.string().trim().min(5).max(30),
  email: optionalEmail,
  telegramUsername: optionalTrimmedString(64),
  telegramProfileUrl: optionalTrimmedString(256),
  potentialServiceId: z.string().uuid().optional(),
  assignedToId: z.string().uuid().optional(),
  preferredCallbackAt: z.string().optional(),
  nextFollowUpAt: z.string().optional(),
});

// ─── Body: Update Cold Call ─────────────────────────────────────────────────

export const updateColdCallSchema = z.object({
  source: optionalTrimmedString(100),
  sourceRef: optionalTrimmedString(200),
  companyName: optionalTrimmedString(200),
  contactName: optionalTrimmedString(200),
  phone: z.string().trim().min(5).max(30).optional(),
  email: optionalEmail,
  telegramUsername: optionalTrimmedString(64),
  telegramProfileUrl: optionalTrimmedString(256),
  potentialServiceId: z.string().uuid().optional().nullable(),
  assignedToId: z.string().uuid().optional().nullable(),
  preferredCallbackAt: z.string().optional().nullable(),
  nextFollowUpAt: z.string().optional().nullable(),
  lastContactedAt: z.string().optional().nullable(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "Необходимо указать хотя бы одно поле" }
);

// ─── Body: Update Status ────────────────────────────────────────────────────

export const updateColdCallStatusSchema = z.object({
  status: coldLeadStatusEnum,
  nextFollowUpAt: z.string().optional().nullable(),
});

// ─── Body: Create Note ──────────────────────────────────────────────────────

export const createColdCallNoteSchema = z.object({
  body: z.string().trim().min(1).max(5000),
});

// ─── Body: Import ───────────────────────────────────────────────────────────

export const importColdCallRowSchema = z.object({
  source: optionalTrimmedString(100),
  sourceRef: optionalTrimmedString(200),
  companyName: optionalTrimmedString(200),
  contactName: optionalTrimmedString(200),
  phone: z.string().trim().min(5).max(30),
  email: optionalEmail,
  telegramUsername: optionalTrimmedString(64),
  potentialServiceId: z.string().uuid().optional(),
  assignedToId: z.string().uuid().optional(),
  preferredCallbackAt: z.string().optional(),
  nextFollowUpAt: z.string().optional(),
});

export const importColdCallsSchema = z.object({
  rows: z.array(importColdCallRowSchema).min(1).max(1000),
});

// ─── Types ──────────────────────────────────────────────────────────────────

