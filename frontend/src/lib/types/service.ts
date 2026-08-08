// SHARED: используется и клиентским сайтом (app/services), и админкой (app/admin) — менять с осторожностью
interface ServicePricingTier {
  id: string;
  serviceId: string;
  label: string;
  description: string | null;
  price: string;
  unit: string;
  minValue: number | null;
  maxValue: number | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Service {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string | null;
  basePrice: string;
  currency: string;
  durationMinutes: number | null;
  isActive: boolean;
  sortOrder: number;
  pricingRules: Record<string, unknown> | null;
  tiers: ServicePricingTier[];
  createdAt: string;
  updatedAt: string;
}
