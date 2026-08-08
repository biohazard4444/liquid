import { api } from "./client";
import type { AuditLogEntry, PaginationMeta } from "../types/order";

export async function getAuditLogs(params?: {
  entityType?: string;
  entityId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}): Promise<{ data: AuditLogEntry[]; meta: PaginationMeta }> {
  return api.get("/admin/audit-logs", { params: params as Record<string, string> });
}
