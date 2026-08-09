import { api } from "./client";
import type {
  Order, CreateAdminOrderInput, ProcessOrderInput, UpdateOrderFullInput,
} from "../types/order";

export async function getOrders(params?: Record<string, string>): Promise<{
  data: Order[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}> {
  return api.get("/admin/orders", { params });
}

export async function updateOrderStatus(id: string, statuses: { status?: string; callStatus?: string }): Promise<Order> {
  return api.patch<Order>(`/admin/orders/${id}/status`, statuses);
}

export async function createAdminOrder(input: CreateAdminOrderInput): Promise<Order> {
  return api.post<Order>("/admin/orders", input);
}

export async function processOrder(id: string, input: ProcessOrderInput): Promise<Order> {
  return api.post<Order>(`/admin/orders/${id}/process`, input);
}

export async function updateOrderFull(id: string, input: UpdateOrderFullInput): Promise<Order> {
  return api.patch<Order>(`/admin/orders/${id}/full`, input);
}

export async function assignWorkers(orderId: string, workerIds: string[], options?: { teamBudget?: number; workerPay?: { workerId: string; payType: string; payValue: number }[] }): Promise<Order> {
  return api.post<Order>(`/admin/orders/${orderId}/assign`, {
    workerIds,
    ...(options?.teamBudget !== undefined ? { teamBudget: options.teamBudget } : {}),
    ...(options?.workerPay ? { workerPay: options.workerPay } : {}),
  });
}

export async function deleteOrder(id: string): Promise<void> {
  return api.delete(`/admin/orders/${id}`);
}
