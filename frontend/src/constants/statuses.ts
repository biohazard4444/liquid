// Order statuses — single source of truth
export const ORDER_STATUS = {
  NEW: "NEW",
  CONFIRMED: "CONFIRMED",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

// Call process statuses
export const CALL_PROCESS_STATUS = {
  NEW: "NEW",
  CALLBACK: "CALLBACK",
  DECLINED: "DECLINED",
  ACCEPTED: "ACCEPTED",
} as const;

export type CallProcessStatus = (typeof CALL_PROCESS_STATUS)[keyof typeof CALL_PROCESS_STATUS];

// Order sources
export const ORDER_SOURCE = {
  WEBSITE: "website",
  BOT: "bot",
  PHONE: "phone",
} as const;

// User roles
export const ROLE = {
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  WORKER: "WORKER",
} as const;

export type UserRole = (typeof ROLE)[keyof typeof ROLE];
