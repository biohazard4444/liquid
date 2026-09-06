// Color constants — single source of truth for all hex colors
// Tailwind tokens (bg-accent, text-accent, etc.) are defined in tailwind.config.ts

export const ACCENT_COLOR = "#6fb6ed";

// ─── Status colors (order tracking) ────────────────────────────────────────

export const STATUS_NEW = "#F59E0B";
export const STATUS_CONFIRMED = "#3B82F6";
export const STATUS_IN_PROGRESS = "#8B5CF6";
export const STATUS_FINISHED = "#22C55E";

// ─── Chart palette (AnalyticsDashboard pie/bar charts) ─────────────────────

export const CHART_PALETTE = [
  ACCENT_COLOR,
  "#8cc8f2",
  "#a9d8f6",
  "#c5e6fa",
  "#e0f2fd",
  "#22c55e",
  "#f59e0b",
];

export const SERVICE_COLORS = [
  ACCENT_COLOR,
  "#22c55e",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
];

export const PT_COLORS = [
  ACCENT_COLOR,
  "#22c55e",
  "#f59e0b",
  "#8b5cf6",
];

// ─── Expense category colors ───────────────────────────────────────────────

export const EXPENSE_COLORS: Record<string, string> = {
  WORKER_WAGE: ACCENT_COLOR,
  MATERIALS: "#22c55e",
  TRANSPORT: "#f59e0b",
  RENT: "#8b5cf6",
  PROMO_COMMISSION: "#ec4899",
  OTHER: "#6b7280",
};

// ─── Chart accent colors ──────────────────────────────────────────────────

export const CHART_GREEN = "#22c55e";
export const CHART_RED = "#ef4444";
export const CHART_YELLOW = "#f59e0b";
export const CHART_GRAY = "#6b7280";

// ─── Text / overlay colors ────────────────────────────────────────────────

export const TEXT_PRIMARY = "#111827";
export const TEXT_PLACEHOLDER = "#D1D5DB";

// ─── Background colors ────────────────────────────────────────────────────

export const BG_PRELOADER = "#F8FAFC";

// ─── Accent shadows (rgba derived from ACCENT_COLOR #6fb6ed = rgb 111,182,237) ──

export const ACCENT_SHADOW_SM = "0 4px 16px rgba(111,182,237,0.4)";
export const ACCENT_SHADOW_MD = "0 6px 24px rgba(111,182,237,0.55)";
export const ACCENT_SHADOW_FOCUS = "0 0 0 4px rgba(111,182,237,0.3)";
export const ACCENT_GLOW = "0 0 16px rgba(111,182,237,0.5)";

// ─── Misc ──────────────────────────────────────────────────────────────────

export const CHART_BORDER = "#ffffff";
