import type { Prisma } from "@prisma/client";

// ─── Decimal Serialization ──────────────────────────────────────────────────

function serializeDecimal(value: Prisma.Decimal | number | string | null): string | null {
  if (value === null) return null;
  return value.toString();
}

// ─── Addons Parsing ─────────────────────────────────────────────────────────

export function parseAddons(addons: unknown): Record<string, unknown>[] {
  try {
    return typeof addons === "string" ? JSON.parse(addons) : (addons as Record<string, unknown>[]) || [];
  } catch {
    return [];
  }
}

// ─── Service Serialization ──────────────────────────────────────────────────

type ServiceWithTiers = Prisma.ServiceGetPayload<{
  include: { tiers: true };
}>;

export function serializeService(service: ServiceWithTiers) {
  return {
    id: service.id,
    slug: service.slug,
    title: service.title,
    summary: service.summary,
    description: service.description,
    basePrice: serializeDecimal(service.basePrice),
    currency: service.currency,
    durationMinutes: service.durationMinutes,
    isActive: service.isActive,
    sortOrder: service.sortOrder,
    pricingRules: service.pricingRules,
    tiers: service.tiers.map((tier) => serializeTier(tier)),
    createdAt: service.createdAt.toISOString(),
    updatedAt: service.updatedAt.toISOString(),
  };
}

export function serializeTier(tier: Prisma.ServicePricingTierGetPayload<{}>) {
  return {
    id: tier.id,
    serviceId: tier.serviceId,
    label: tier.label,
    description: tier.description,
    price: serializeDecimal(tier.price),
    unit: tier.unit,
    minValue: tier.minValue,
    maxValue: tier.maxValue,
    sortOrder: tier.sortOrder,
    createdAt: tier.createdAt.toISOString(),
    updatedAt: tier.updatedAt.toISOString(),
  };
}

// ─── Order Serialization (Public) ───────────────────────────────────────────

export function serializeOrderPublic(order: {
  id: string;
  displayId: string;
  serviceId: string | null;
  serviceSlug: string;
  serviceTitle: string;
  propertyType: string | null;
  areaValue: number | null;
  areaUnit: string;
  rooms: number | null;
  bathrooms: number | null;
  scheduledStart: Date;
  scheduledEnd: Date | null;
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
  callbackPreference: string;
  callbackStart: Date | null;
  callbackEnd: Date | null;
  status: string;
  quotedPrice: Prisma.Decimal | null;
  currency: string;
  managerNotes: string | null;
  source: string;
  utmSource: string | null;
  utmCampaign: string | null;
  utmMedium: string | null;
  addons: unknown;
  comment: string | null;
  assignedToId: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: order.id,
    displayId: order.displayId,
    serviceId: order.serviceId,
    serviceSlug: order.serviceSlug,
    serviceTitle: order.serviceTitle,
    propertyType: order.propertyType,
    areaValue: order.areaValue,
    areaUnit: order.areaUnit,
    rooms: order.rooms,
    bathrooms: order.bathrooms,
    scheduledStart: order.scheduledStart?.toISOString() ?? new Date().toISOString(),
    scheduledEnd: order.scheduledEnd?.toISOString() ?? null,
    timezone: order.timezone,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    telegramUsername: order.telegramUsername,
    telegramUserId: order.telegramUserId,
    telegramProfileUrl: order.telegramProfileUrl,
    addressLine1: order.addressLine1,
    addressLine2: order.addressLine2,
    city: order.city,
    state: order.state,
    postalCode: order.postalCode,
    callbackPreference: order.callbackPreference,
    callbackStart: order.callbackStart?.toISOString() ?? null,
    callbackEnd: order.callbackEnd?.toISOString() ?? null,
    status: order.status,
    quotedPrice: order.quotedPrice?.toString() ?? null,
    currency: order.currency,
    managerNotes: order.managerNotes,
    source: order.source,
    utmSource: order.utmSource,
    utmCampaign: order.utmCampaign,
    utmMedium: order.utmMedium,
    addons: parseAddons(order.addons),
    comment: order.comment,
    assignedToId: order.assignedToId,
    createdAt: order.createdAt?.toISOString() ?? new Date().toISOString(),
    updatedAt: order.updatedAt?.toISOString() ?? new Date().toISOString(),
  };
}

// ─── Order Serialization (Admin) ────────────────────────────────────────────

type OrderWithRelations = Prisma.OrderGetPayload<{
  include: {
    service: { select: { id: true; slug: true; title: true } };
    assignedTo: { select: { id: true; fullName: true; email: true } };
    workers: { include: { worker: { select: { id: true; name: true; phone: true } } } };
  };
}>;

export function serializeOrderAdmin(order: OrderWithRelations | null) {
  if (!order) return null;
  return {
    id: order.id,
    displayId: order.displayId,
    serviceId: order.serviceId,
    service: order.service
      ? { id: order.service.id, slug: order.service.slug, title: order.service.title }
      : null,
    serviceSlug: order.serviceSlug,
    serviceTitle: order.serviceTitle,
    propertyType: order.propertyType,
    areaValue: order.areaValue,
    areaUnit: order.areaUnit,
    rooms: order.rooms,
    bathrooms: order.bathrooms,
    scheduledStart: order.scheduledStart?.toISOString() ?? new Date().toISOString(),
    scheduledEnd: order.scheduledEnd?.toISOString() ?? null,
    timezone: order.timezone,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    telegramUsername: order.telegramUsername,
    telegramUserId: order.telegramUserId,
    telegramProfileUrl: order.telegramProfileUrl,
    addressLine1: order.addressLine1,
    addressLine2: order.addressLine2,
    city: order.city,
    state: order.state,
    postalCode: order.postalCode,
    callbackPreference: order.callbackPreference,
    callbackStart: order.callbackStart?.toISOString() ?? null,
    callbackEnd: order.callbackEnd?.toISOString() ?? null,
    status: order.status,
    cancelReason: order.cancelReason,
    callStatus: order.callStatus,
    callProcessStatus: order.callProcessStatus,
    nextFollowUpAt: order.nextFollowUpAt?.toISOString() ?? null,
    quotedPrice: serializeDecimal(order.quotedPrice),
    currency: order.currency,
    managerNotes: order.managerNotes,
    source: order.source,
    sourceDetail: order.sourceDetail,
    utmSource: order.utmSource,
    utmCampaign: order.utmCampaign,
    utmMedium: order.utmMedium,
    comment: order.comment,
    addons: parseAddons(order.addons),
    reviewRating: order.reviewRating,
    reviewComment: order.reviewComment,
    cleaningStartedAt: order.cleaningStartedAt?.toISOString() ?? null,
    cleaningFinishedAt: order.cleaningFinishedAt?.toISOString() ?? null,
    teamBudget: serializeDecimal((order as any).teamBudget ?? null),
    assignedTo: order.assignedTo
      ? { id: order.assignedTo.id, fullName: order.assignedTo.fullName, email: order.assignedTo.email }
      : null,
    workers: (order.workers ?? []).filter((ow: any) => ow?.worker).map((ow: any) => ({
      id: ow.worker.id,
      name: ow.worker.name,
      phone: ow.worker.phone,
      payType: ow.payType || "fixed",
      payValue: serializeDecimal(ow.payValue ?? 0),
    })),
    createdAt: order.createdAt?.toISOString() ?? new Date().toISOString(),
    updatedAt: order.updatedAt?.toISOString() ?? new Date().toISOString(),
  };
}
