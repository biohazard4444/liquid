import { api } from "./client";
import type { Worker, UserRole } from "../types/order";

export async function getWorkers(includeInactive?: boolean): Promise<Worker[]> {
  const params = includeInactive ? { includeInactive: "true" } : undefined;
  const res = await api.get<{ data: Worker[] }>("/admin/workers", { params });
  return res.data;
}

export async function createWorker(data: {
  name: string;
  phone?: string;
  email?: string;
  telegram?: string;
  role?: UserRole;
  password?: string;
}): Promise<Worker> {
  return api.post<Worker>("/admin/workers", data);
}

export async function updateWorker(id: string, data: {
  name?: string;
  phone?: string;
  email?: string;
  telegram?: string | null;
  isActive?: boolean;
  password?: string;
}): Promise<Worker> {
  return api.patch<Worker>(`/admin/workers/${id}`, data);
}

export async function deleteWorker(id: string): Promise<Worker> {
  return api.delete<Worker>(`/admin/workers/${id}`);
}
