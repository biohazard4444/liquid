import type { LoginInput, LoginResponse } from "../types/auth";
import { api, setUserRole } from "../api/client";
import { STORAGE_KEYS } from "@/constants/storage-keys";
import { ROLE } from "@/constants/statuses";

export async function login(input: LoginInput): Promise<LoginResponse> {
  const res = await api.post<LoginResponse>("/auth/login", input);
  // Store role in sessionStorage for UI purposes (not a secret)
  if (res.user?.role) {
    setUserRole(res.user.role);
  }
  return res;
}

export async function validateToken(role?: string): Promise<boolean> {
  try {
    // Token is in httpOnly cookie — just try to access a protected endpoint
    const endpoint = role === ROLE.WORKER ? "/worker/orders?limit=1" : "/admin/orders?limit=1";
    await api.get(endpoint);
    return true;
  } catch {
    return false;
  }
}

export async function logout(): Promise<void> {
  try {
    await api.post("/auth/logout");
  } catch {
    // Best-effort — clear client state even if server call fails
  }
  clearAuthSession();
}

const SESSION_KEYS = [STORAGE_KEYS.AUTH, STORAGE_KEYS.ROLE] as const;

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  for (const key of SESSION_KEYS) {
    sessionStorage.removeItem(key);
  }
  setUserRole(null);
}
