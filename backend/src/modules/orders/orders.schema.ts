import { z } from "zod";
import { SLOT_CONFIG } from "../../config/slots.js";
import { generateSlotTimes } from "../../lib/slots.js";

const callbackPreferenceSchema = z.enum([
  "ASAP",
  "MORNING",
  "AFTERNOON",
  "EVENING",
  "CUSTOM"
]);

const emptyStringToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalTrimmedString = (maxLength: number) =>
  z.preprocess(
    emptyStringToUndefined,
    z.string().trim().min(1).max(maxLength).optional()
  );

const optionalEmail = z.preprocess(
  emptyStringToUndefined,
  z.string().trim().max(254).email().optional()
);

export const createPublicOrderSchema = z.object({
  serviceSlug: z.string().trim().min(1).max(120),

  propertyType: optionalTrimmedString(60),
  areaValue: z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().positive().max(100000).optional()
  ),
  areaUnit: optionalTrimmedString(10).default("m²"),
  rooms: z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().min(1).max(50).optional()
  ),
  bathrooms: z.preprocess(
    emptyStringToUndefined,
    z.coerce.number().int().min(1).max(20).optional()
  ),

  scheduledStart: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?:[+-]\d{2}:\d{2})?$/, "Формат: YYYY-MM-DDTHH:MM")
    .refine((val) => {
      const time = val.split("T")[1];
      const allowedSlots = generateSlotTimes(SLOT_CONFIG.clientStepMinutes);
      return allowedSlots.includes(time);
    }, `Время должно быть одним из слотов: ${generateSlotTimes(SLOT_CONFIG.clientStepMinutes).join(", ")}`),
  scheduledEnd: z.string().optional(),
  timezone: z.string().trim().min(1).max(50).default("UTC"),

  customerName: z.string().trim().min(1).max(120),
  customerPhone: z.string().trim().min(5).max(30),
  customerEmail: optionalEmail,

  telegramUsername: optionalTrimmedString(64),
  telegramUserId: optionalTrimmedString(64),
  telegramProfileUrl: optionalTrimmedString(256),

  addressLine1: optionalTrimmedString(255),
  addressLine2: optionalTrimmedString(255),
  city: optionalTrimmedString(80),
  state: optionalTrimmedString(80),
  postalCode: optionalTrimmedString(20),

  callbackPreference: callbackPreferenceSchema.default("ASAP"),
  callbackStart: z.string().optional(),
  callbackEnd: z.string().optional(),

  utmSource: optionalTrimmedString(120),
  utmCampaign: optionalTrimmedString(120),
  utmMedium: optionalTrimmedString(120),

  source: z.enum(["website", "bot", "phone"]).default("website"),

  // quotedPrice is computed server-side — never trust client-supplied price
  addons: z.array(z.object({
    slug: z.string().trim().min(1).max(100).regex(/^[a-z0-9-]+$/),
    qty: z.number().int().positive().max(999),
  })).optional(),
  comment: z.string().trim().max(500).optional(),
  promoCode: z.string().trim().max(30).optional(),
}).refine(
  (data) => {
    if (data.callbackPreference === "CUSTOM") {
      return data.callbackStart && data.callbackEnd && data.callbackStart < data.callbackEnd;
    }
    return true;
  },
  {
    message: "callbackStart and callbackEnd are required when callbackPreference is CUSTOM, and callbackStart must be before callbackEnd",
    path: ["callbackStart"]
  }
);

type CreatePublicOrderInput = z.infer<typeof createPublicOrderSchema>;

export const publicOrderIdSchema = z.object({
  id: z.string().uuid("ID заказа должен быть валидным UUID"),
});

export const rateOrderSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});