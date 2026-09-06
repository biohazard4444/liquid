// Shared slot configuration — single source of truth for frontend and backend

export const SLOT_CONFIG = {
  workingHours: { start: 9, end: 19 },
  clientStepMinutes: 180,
  adminStepMinutes: 60,
  bookingLimit: 5,
  minLeadHours: 3,
  maxAdvanceDays: 7,
} as const;
