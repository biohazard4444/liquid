// SHARED: используется админкой (components/admin) — менять с осторожностью
import { MIN_PRICE } from "@/constants/calculator-data";
import { ORDER_STATUS, CALL_PROCESS_STATUS } from "@/constants/statuses";

// ─── Timezone Helper ──────────────────────────────────────────────────────

/** Converts "2026-08-02T12:00" (datetime-local) to "2026-08-02T12:00+03:00" so Node.js new Date() parses it as local time, not UTC */
export function toLocalISO(dtLocal: string): string {
  if (!dtLocal || dtLocal.includes("T") && (dtLocal.endsWith("Z") || dtLocal.includes("+") || dtLocal.match(/\d{2}:\d{2}$/) === null)) {
    return dtLocal;
  }
  const offset = -new Date().getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const h = String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0");
  const m = String(Math.abs(offset) % 60).padStart(2, "0");
  return `${dtLocal}${sign}${h}:${m}`;
}

/** Converts UTC ISO "2026-08-02T09:00:00.000Z" to local datetime-local "2026-08-02T12:00" */
export function utcToLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch { return ""; }
}

// ─── Date Formatting ────────────────────────────────────────────────────────

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const MONTHS_FULL = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

export function formatDateWords(iso: string): string {
  const d = new Date(iso);
  const day = d.getDate();
  const month = MONTHS_FULL[d.getMonth()];
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

// ─── ID Formatting ──────────────────────────────────────────────────────────

export function shortId(order: { id: string; displayId?: string }): string {
  return order.displayId || order.id.slice(-6).toUpperCase();
}

// ─── Price Formatting ───────────────────────────────────────────────────────

export function formatPrice(price: string | number | null | undefined, enforceMinimum = true): string {
  if (price === null || price === undefined || price === "") return "";
  let num = typeof price === "string" ? Number(price) : price;
  if (Number.isNaN(num) || num === 0) return "0 ₽";
  if (enforceMinimum && num < MIN_PRICE) num = MIN_PRICE;
  return num.toLocaleString("ru-RU") + " ₽";
}

// ─── Order Rollback Config ──────────────────────────────────────────────────

export const ROLLBACK_MAP: Record<string, string> = {
  CONFIRMED: "NEW",
  IN_PROGRESS: "CONFIRMED",
};

export const ROLLBACK_LABELS: Record<string, string> = {
  CONFIRMED: "Вернуть в «Создана»",
  IN_PROGRESS: "Вернуть в «Принята»",
};

// ─── CRM Status Configs ────────────────────────────────────────────────────

export const sourceLabels: Record<string, string> = {
  WEBSITE: "Сайт",
  website: "Сайт",
  BOT: "Telegram бот",
  bot: "Telegram бот",
  PHONE: "Телефон",
  phone: "Телефон",
};

export const callProcessStatusConfig: Record<string, { label: string; color: string; bg: string }> = {
  [CALL_PROCESS_STATUS.NEW]: { label: "Новая", color: "text-[#3b82f6]", bg: "bg-blue-50" },
  [CALL_PROCESS_STATUS.CALLBACK]: { label: "Перезвонить", color: "text-[#f59e0b]", bg: "bg-amber-50" },
  [CALL_PROCESS_STATUS.DECLINED]: { label: "Отказ", color: "text-[#ef4444]", bg: "bg-red-50" },
  [CALL_PROCESS_STATUS.ACCEPTED]: { label: "Согласился", color: "text-[#22c55e]", bg: "bg-green-50" },
};

export const clientStatusConfig: Record<string, { label: string; color: string; bg: string; dot: string }> = {
  [ORDER_STATUS.NEW]: { label: "Создана", color: "text-[#3b82f6]", bg: "bg-blue-50", dot: "bg-[#3b82f6]" },
  [ORDER_STATUS.CONFIRMED]: { label: "Принята", color: "text-[#6366f1]", bg: "bg-indigo-50", dot: "bg-[#6366f1]" },
  [ORDER_STATUS.IN_PROGRESS]: { label: "Уборка", color: "text-[#f59e0b]", bg: "bg-amber-50", dot: "bg-[#f59e0b]" },
  [ORDER_STATUS.COMPLETED]: { label: "Завершена", color: "text-[#22c55e]", bg: "bg-green-50", dot: "bg-[#22c55e]" },
  [ORDER_STATUS.CANCELLED]: { label: "Отменена", color: "text-[#ef4444]", bg: "bg-red-50", dot: "bg-[#ef4444]" },
};

export const auditActionLabels: Record<string, string> = {
  create: "Создание",
  update: "Редактирование",
  status_change: "Смена статуса",
  worker_status_change: "Смена статуса (работник)",
  delete: "Удаление",
  process: "Обработка",
  assign_workers: "Назначение исполнителей",
  deactivate: "Деактивация",
  note_added: "Добавление заметки",
};

// ─── Date Helpers ──────────────────────────────────────────────────────────

export function getDefaultCallbackTime(): string {
  const now = new Date();
  const target = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  let h = target.getHours();
  let m = target.getMinutes();
  m = Math.round(m / 10) * 10;
  if (m >= 60) { h += 1; m = 0; }
  if (h < 9) { h = 9; m = 0; }
  else if (h >= 19) { target.setDate(target.getDate() + 1); h = 9; m = 0; }
  const y = target.getFullYear();
  const mo = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${mo}-${d}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
