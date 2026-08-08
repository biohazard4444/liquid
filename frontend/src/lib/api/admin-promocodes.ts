import { api } from "./client";

export interface PromoCode {
  id: string;
  code: string;
  description: string | null;
  discountType: "fixed" | "percent";
  discountValue: string;
  commissionType: "fixed" | "percent";
  commissionValue: string;
  maxUses: number | null;
  useCount: number;
  expiresAt: string | null;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePromoCodeInput {
  code: string;
  description?: string;
  discountType: "fixed" | "percent";
  discountValue: number;
  commissionType: "fixed" | "percent";
  commissionValue: number;
  maxUses?: number;
  expiresAt?: string;
}

interface UpdatePromoCodeInput {
  code?: string;
  description?: string | null;
  discountType?: "fixed" | "percent";
  discountValue?: number;
  commissionType?: "fixed" | "percent";
  commissionValue?: number;
  maxUses?: number | null;
  expiresAt?: string | null;
  isActive?: boolean;
}

export async function getPromoCodes(params?: Record<string, string>): Promise<{
  data: PromoCode[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  return api.get("/admin/promocodes", { params });
}

export async function createPromoCode(input: CreatePromoCodeInput): Promise<PromoCode> {
  return api.post<PromoCode>("/admin/promocodes", input);
}

export async function updatePromoCode(id: string, input: UpdatePromoCodeInput): Promise<PromoCode> {
  return api.patch<PromoCode>(`/admin/promocodes/${id}`, input);
}

export async function deletePromoCode(id: string): Promise<void> {
  return api.delete(`/admin/promocodes/${id}`);
}

export async function validatePromoCode(code: string): Promise<{
  valid: boolean;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: string;
}> {
  return api.post("/promocodes/validate", { code });
}
