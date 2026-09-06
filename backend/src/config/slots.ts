// Booking slot configuration — re-exports from shared + backend-only extras

import { SLOT_CONFIG as SHARED_SLOT_CONFIG } from "../../../shared/slots.js";

export const SLOT_CONFIG = {
  ...SHARED_SLOT_CONFIG,
  timezone: process.env.SLOT_TIMEZONE || "Europe/Moscow",
  allowedSteps: [60, 180] as const,
};

export type AllowedStep = (typeof SLOT_CONFIG.allowedSteps)[number];
