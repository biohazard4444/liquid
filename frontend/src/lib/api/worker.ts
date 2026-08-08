import { api } from "./client";
import type { Order } from "../types/order";

export async function getWorkerOrders(): Promise<Order[]> {
  const res = await api.get<{ data: Order[] }>("/worker/orders");
  return res.data;
}

export async function updateWorkerOrderStatus(orderId: string, status: string): Promise<Order> {
  return api.patch<Order>(`/worker/orders/${orderId}/status`, { status });
}

export async function getWorkerStats(params?: { from?: string; to?: string }): Promise<{ completedOrders: number; totalRevenue: string; personalEarnings: string; avgRating: string | null; ratedOrders: number }> {
  return api.get("/worker/stats", { params });
}
