import { api } from "./client";
import type { Service } from "../types/service";
import type { Order, CreateOrderInput } from "../types/order";
import type { SlotAvailabilityResponse } from "../types/slot";

export async function getSlotAvailability(
  date: string,
  step: 60 | 180
): Promise<SlotAvailabilityResponse> {
  return api.get("/slots", { params: { date, step: String(step) } });
}

export async function getService(slug: string): Promise<Service> {
  return api.get<Service>(`/services/${slug}`);
}

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  return api.post<Order>("/orders", input);
}
