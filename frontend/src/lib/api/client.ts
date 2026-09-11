// SHARED: используется и клиентским сайтом (app/checkout), и админкой (app/admin) — менять с осторожностью
import { STORAGE_KEYS } from "@/constants/storage-keys";

function getDefaultApiBase() {
  if (typeof window === "undefined") return "http://localhost:4000/api/v1";

  const { protocol, hostname } = window.location;
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return "http://localhost:4000/api/v1";
  }

  // Allows a phone on the same Wi-Fi to use the computer's LAN address.
  return `${protocol}//${hostname}:4000/api/v1`;
}

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? getDefaultApiBase();

// ─── Role Storage (in sessionStorage — not a secret, just UI state) ─────────

let userRole: string | null =
  typeof window !== "undefined"
    ? sessionStorage.getItem(STORAGE_KEYS.ROLE)
    : null;

export function setUserRole(role: string | null) {
  userRole = role;
  if (typeof window !== "undefined") {
    if (role) {
      sessionStorage.setItem(STORAGE_KEYS.ROLE, role);
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.ROLE);
    }
  }
}

// ─── Backward compat: setAccessToken now just stores role ───────────────────

export function setAccessToken(_token: string | null, role?: string) {
  if (role) setUserRole(role);
}

// ─── Auto-Refresh (JWT + httpOnly refresh-token cookie) ────────────────────

let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) return false;
      const data = await res.json();
      // Access token is now set as httpOnly cookie by the server
      // We just need to store the role from the response
      if (data.user?.role) {
        setUserRole(data.user.role);
      }
      return !!data.accessToken;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// ─── Fetch Wrapper ──────────────────────────────────────────────────────────

interface RequestOptions extends Omit<RequestInit, "method" | "body"> {
  params?: Record<string, string>;
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  const url = new URL(`${API_BASE}${path}`, window.location.origin);

  if (options.params) {
    Object.entries(options.params).forEach(([k, v]) => url.searchParams.set(k, v));
  }

  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (body) {
    headers["Content-Type"] = "application/json";
  }

  // No Authorization header needed — access token is in httpOnly cookie
  const { params: _params, headers: _headers, ...restOptions } = options;
  const res = await fetch(url.toString(), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: "include", // Always send cookies
    ...restOptions,
  });

  // ─── 401 → try refresh, then retry once ───────────────────────────────
  if (res.status === 401 && !path.includes("/auth/")) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      // Retry original request — new cookie will be sent automatically
      const retryRes = await fetch(url.toString(), {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        credentials: "include",
        ...restOptions,
      });
      if (!retryRes.ok) {
        const err = await retryRes.json().catch(() => ({ message: retryRes.statusText }));
        throw new ApiError(retryRes.status, err.message ?? "Ошибка запроса", err);
      }
      if (retryRes.status === 204) return undefined as T;
      return retryRes.json();
    }
    // Refresh failed → force logout
    setUserRole(null);
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(STORAGE_KEYS.AUTH);
      sessionStorage.removeItem(STORAGE_KEYS.ROLE);
      if (!window.location.pathname.includes("/login")) {
        window.location.href = "/login";
      }
    }
    throw new ApiError(401, "Сессия истекла. Войдите снова.", undefined);
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    let msg: string;
    try {
      msg = String(error?.message ?? "Ошибка запроса");
      if (error?.details?.fieldErrors && typeof error.details.fieldErrors === "object" && !Array.isArray(error.details.fieldErrors)) {
        const entries = Object.entries(error.details.fieldErrors);
        const valid = entries.filter(([, v]) => Array.isArray(v) && (v as unknown[]).length > 0);
        if (valid.length > 0) {
          msg += " (" + valid.map(([k, v]) => `${k}: ${(v as string[]).join(", ")}`).join("; ") + ")";
        }
      } else if (Array.isArray(error?.details) && error.details.length > 0) {
        const parts = error.details
          .filter((d: any) => d?.message)
          .map((d: any) => d.path?.length ? `${d.path.join(".")}: ${d.message}` : d.message);
        if (parts.length > 0) {
          msg += " (" + parts.join("; ") + ")";
        }
      }
    } catch {
      msg = `Ошибка ${res.status}`;
    }
    throw new ApiError(res.status, msg, error);
  }

  if (res.status === 204) return undefined as T;

  return res.json();
}

// ─── Error Class ────────────────────────────────────────────────────────────

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// ─── Typed HTTP Methods ─────────────────────────────────────────────────────

export const api = {
  get: <T>(path: string, opts?: RequestOptions) => request<T>("GET", path, undefined, opts),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  delete: <T>(path: string) => request<T>("DELETE", path),
};
