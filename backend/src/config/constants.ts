// ─── API ──────────────────────────────────────────────────────────────────────
export const API_PREFIX = "/api/v1";

// ─── Display ID generation ────────────────────────────────────────────────────
export const DISPLAY_ID_MIN = 1000;
export const DISPLAY_ID_RANGE = 9000;
export const MAX_DISPLAY_ID_RETRIES = 5;

// ─── Query limits ─────────────────────────────────────────────────────────────
export const CHART_DATA_LIMIT = 1000;
export const TOP_SERVICES_LIMIT = 10;

// ─── Auth token TTLs ─────────────────────────────────────────────────────────
export const REFRESH_TOKEN_TTL_DAYS = 7;
export const REFRESH_TOKEN_TTL_SECONDS = REFRESH_TOKEN_TTL_DAYS * 86400;
export const REFRESH_TOKEN_TTL_MS = REFRESH_TOKEN_TTL_DAYS * 86400_000;
export const ACCESS_TOKEN_TTL_MINUTES = 15;
export const ACCESS_TOKEN_TTL_SECONDS = ACCESS_TOKEN_TTL_MINUTES * 60;

// ─── Price rounding ───────────────────────────────────────────────────────────
export const PRICE_ROUNDING_BASE = 100;
export const PRICE_PSYCHOLOGICAL_OFFSET = 1;
