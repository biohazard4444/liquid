// Booking slot configuration — single source of truth for scheduling logic

export const SLOT_CONFIG = {
  workingHours: { start: 9, end: 19 },  // 09:00 — 18:00 inclusive (last slot at 18:00, end is exclusive)
  clientStepMinutes: 180,               // every 3 hours
  adminStepMinutes: 60,                 // every 1 hour
  bookingLimit: 5,                       // max bookings per slot
  minLeadHours: 3,                      // minimum lead time before slot start
  maxAdvanceDays: 7,                    // today + 7 days inclusive
  timezone: process.env.SLOT_TIMEZONE || "Europe/Moscow",
  allowedSteps: [60, 180] as const,     // allowed step values for API validation
};

export type AllowedStep = (typeof SLOT_CONFIG.allowedSteps)[number];
