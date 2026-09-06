// SHARED: используется и клиентским сайтом (app/checkout), и админкой (app/admin) — менять с осторожностью

type OrderStatus = "NEW" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

type CallStatus = "NOT_CONTACTED" | "NOT_REACHED" | "CONFIRMED" | "CANCELLED_CLIENT" | "IN_PROGRESS";

type CallbackPreference = "ASAP" | "MORNING" | "AFTERNOON" | "EVENING" | "CUSTOM";

type OrderSource = "WEBSITE" | "BOT" | "PHONE";

type CallProcessStatus = "NEW" | "CALLBACK" | "DECLINED" | "ACCEPTED";

export interface AuditLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  actorId?: string | null;
  actorName?: string | null;
  changes?: Record<string, { before: unknown; after: unknown }> | null;
  meta?: Record<string, unknown> | null;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Order {
  id: string;
  serviceId: string | null;
  serviceSlug: string;
  serviceTitle: string;
  propertyType: string | null;
  areaValue: number | null;
  areaUnit: string;
  rooms: number | null;
  bathrooms: number | null;
  scheduledStart: string;
  scheduledEnd: string | null;
  timezone: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  telegramUsername: string | null;
  telegramUserId: string | null;
  telegramProfileUrl: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  callbackPreference: CallbackPreference;
  callbackStart: string | null;
  callbackEnd: string | null;
  status: OrderStatus;
  callStatus: CallStatus;
  callProcessStatus?: CallProcessStatus;
  nextFollowUpAt?: string | null;
  displayId?: string;
  quotedPrice: string | null;
  currency: string;
  managerNotes: string | null;
  source: OrderSource;
  sourceDetail?: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  utmMedium: string | null;
  addons?: { slug: string; qty: number }[];
  comment?: string | null;
  cancelReason?: string | null;
  reviewRating?: number | null;
  reviewComment?: string | null;
  cleaningStartedAt?: string | null;
  cleaningFinishedAt?: string | null;
  assignedToId: string | null;
  assignedTo?: { id: string; fullName: string; email: string } | null;
  workers?: { id: string; name: string; phone?: string | null; payType?: string; payValue?: string }[];
  service?: { id: string; slug: string; title: string } | null;
  teamBudget?: string | null;
  myPayAmount?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderInput {
  serviceSlug: string;
  propertyType?: string;
  areaValue?: number;
  areaUnit?: string;
  rooms?: number;
  bathrooms?: number;
  scheduledStart: string;
  scheduledEnd?: string;
  timezone?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  telegramUsername?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  callbackPreference?: CallbackPreference;
  callbackStart?: string;
  callbackEnd?: string;
  utmSource?: string;
  utmCampaign?: string;
  utmMedium?: string;
  quotedPrice?: number;
  addons?: { slug: string; qty: number }[];
  comment?: string;
  promoCode?: string;
  captchaToken?: string;
}

export interface CreateAdminOrderInput {
  serviceSlug: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  telegramUsername?: string;
  scheduledStart: string;
  scheduledEnd?: string;
  timezone?: string;
  propertyType?: string;
  areaValue?: number;
  rooms?: number;
  bathrooms?: number;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  addons?: { slug: string; qty: number }[];
  comment?: string;
  quotedPrice?: number;
  managerNotes?: string;
  promoCode?: string;
}

export interface ProcessOrderInput {
  result: "CALLBACK" | "DECLINED" | "ACCEPTED";
  nextFollowUpAt?: string;
  assignedWorkers?: { workerId: string; payType: string; payValue: number }[];
  teamBudget?: number;
  quotedPrice?: number;
  managerNotes?: string;
}

export interface UpdateOrderFullInput {
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  telegramUsername?: string;
  scheduledStart?: string;
  scheduledEnd?: string;
  propertyType?: string;
  areaValue?: number;
  rooms?: number;
  bathrooms?: number;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  serviceSlug?: string;
  addons?: { slug: string; qty: number }[];
  comment?: string;
  quotedPrice?: number;
  managerNotes?: string;
  source?: OrderSource;
  sourceDetail?: string;
  cancelReason?: string;
  reviewRating?: number | null;
  reviewComment?: string;
  cleaningStartedAt?: string;
  cleaningFinishedAt?: string;
}

// Re-export moved types for backward compatibility
export type { User, UserRole } from "./user";
export type { Worker } from "./worker";
export type { LoginInput, LoginResponse } from "./auth";
