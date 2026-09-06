"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Search, Phone, Globe, Send, Calendar,
  MapPin, User, X, RotateCcw, ArrowDown, ArrowUp, Loader2,
} from "lucide-react";
import { getOrders, updateOrderStatus } from "@/lib/api/services";
import { clearAuthSession } from "@/lib/admin/auth";
import {
  formatDate, formatDateWords, shortId, formatPrice, clientStatusConfig,
  callProcessStatusConfig, sourceLabels, ROLLBACK_MAP, ROLLBACK_LABELS,
} from "@/lib/utils";
import { additionalServiceNames, MIN_PRICE } from "@/constants/calculator-data";
import { ORDER_STATUS, CALL_PROCESS_STATUS } from "@/constants/statuses";
import { telegramUrl } from "@/constants/contacts";
import { useServicesContext } from "@/components/layout/ServicesProvider";
import { STORAGE_KEYS } from "@/constants/storage-keys";
import type { Order } from "@/lib/types/order";
import { AddOrderForm } from "./AddOrderForm";
import { ProcessOrderModal } from "./ProcessOrderModal";
import { OrderDetailPanel } from "./OrderDetailPanel";
import { ConfirmDialog } from "./ConfirmDialog";
import { TelegramIcon } from "@/components/ui/TelegramIcon";

type SortBy = "createdAt" | "scheduledStart";

const sourceIconMap: Record<string, React.ReactNode> = {
  WEBSITE: <Globe className="h-3.5 w-3.5" />,
  BOT: <Send className="h-3.5 w-3.5" />,
  PHONE: <Phone className="h-3.5 w-3.5" />,
};

const statusFilterMap: Record<string, string[]> = {
  new: [ORDER_STATUS.NEW],
  confirmed: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.IN_PROGRESS],
  callback: [ORDER_STATUS.NEW, ORDER_STATUS.CONFIRMED, ORDER_STATUS.IN_PROGRESS],
  archive: [ORDER_STATUS.COMPLETED, ORDER_STATUS.CANCELLED],
};

function StatusBadge({ status }: { status: string }) {
  const cfg = clientStatusConfig[status];
  if (!cfg) return <span className="text-xs text-gray-400">{status}</span>;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${cfg.bg} ${cfg.color}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

function CallBadge({ status }: { status?: string }) {
  if (!status) return null;
  const cfg = callProcessStatusConfig[status];
  if (!cfg) return null;
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${cfg.bg} ${cfg.color}`}>
      {cfg.label}
    </span>
  );
}

function SourceIcon({ source }: { source: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
      source === "PHONE" ? "bg-amber-50 text-amber-700"
        : source === "BOT" ? "bg-green-50 text-green-700"
        : "bg-blue-50 text-blue-700"
    }`}>
      {sourceIconMap[source] || <Globe className="h-3.5 w-3.5" />}
      {sourceLabels[source] || source}
    </span>
  );
}

function WorkerNames({ order }: { order: Order }) {
  if (order.workers && order.workers.length > 0) {
    return (
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {order.workers.map((w) => {
          const val = Number(w.payValue) || 0;
          return (
            <span key={w.id} className="text-xs text-gray-500">
              {w.name}
              {val > 0 && (
                <span className="text-accent font-medium ml-1">
                  {w.payType === "percent" ? `${val}%` : formatPrice(val, false)}
                </span>
              )}
            </span>
          );
        })}
      </div>
    );
  }
  if (order.assignedTo) {
    return <span className="text-xs text-gray-500">{order.assignedTo.fullName}</span>;
  }
  return null;
}

// ─── Action buttons (standardized 40×40) ───────────────────────────────────

const STATUS_FORWARD: Record<string, { status: string; label: string; color: string }> = {
  [ORDER_STATUS.NEW]: { status: ORDER_STATUS.CONFIRMED, label: "Принять", color: "bg-indigo-500 hover:bg-indigo-600 text-white" },
  [ORDER_STATUS.CONFIRMED]: { status: ORDER_STATUS.IN_PROGRESS, label: "Уборка", color: "bg-accent hover:bg-accent-hover text-white" },
  [ORDER_STATUS.IN_PROGRESS]: { status: ORDER_STATUS.COMPLETED, label: "Завершено", color: "bg-accent hover:bg-accent-hover text-white" },
};

function CardActions({ order, onProcess, onRefresh }: {
  order: Order;
  onProcess: () => void;
  onRefresh: () => void;
}) {
  const canRollback = order.status in ROLLBACK_MAP;
  const forward = STATUS_FORWARD[order.status];
  const canProcess = (order.status === ORDER_STATUS.NEW && (order.callProcessStatus === CALL_PROCESS_STATUS.NEW || !order.callProcessStatus)) || order.callProcessStatus === CALL_PROCESS_STATUS.CALLBACK;
  const { getAreaPrice, getAddonPrice } = useServicesContext();

  // Calculate expected price (before rounding) to detect real discount
  const calculateExpectedPrice = (): number | null => {
    if (!order.areaValue) return null;
    let total = 0;
    const areaPrice = getAreaPrice(order.serviceSlug);
    if (areaPrice > 0) {
      total = areaPrice * order.areaValue;
    }
    if (order.addons && order.addons.length > 0) {
      for (const addon of order.addons) {
        total += getAddonPrice(addon.slug) * addon.qty;
      }
    }
    return total > 0 ? total : null;
  };

  // Same rounding as backend + frontend: floor(price/100)*100 - 1
  const roundPrice = (p: number) => Math.floor(p / 100) * 100 - 1;

  const rawExpected = calculateExpectedPrice();
  const expectedPrice = rawExpected !== null ? Math.max(roundPrice(rawExpected), MIN_PRICE) : null;
  const quotedPriceNum = order.quotedPrice ? Number(order.quotedPrice) : null;

  // Discount % only when user manually set price LOWER than expected (after rounding)
  // Threshold > 100₽ to skip rounding noise
  const priceDiff = (expectedPrice && quotedPriceNum) ? expectedPrice - quotedPriceNum : 0;
  const discountPercent = (priceDiff > 100 && expectedPrice && quotedPriceNum)
    ? Math.round((priceDiff / expectedPrice) * 100)
    : null;

  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    danger?: boolean;
    action: () => void;
  } | null>(null);

  async function handleForward(e: React.MouseEvent) {
    e.stopPropagation();
    if (!forward) return;
    setConfirmAction({
      title: "Сменить статус",
      message: `Перевести в «${clientStatusConfig[forward.status]?.label || forward.status}»?`,
      action: async () => {
        try {
          await updateOrderStatus(order.id, { status: forward.status });
          onRefresh();
        } catch {}
      },
    });
  }

  async function handleRollback(e: React.MouseEvent) {
    e.stopPropagation();
    const target = ROLLBACK_MAP[order.status];
    if (!target) return;
    setConfirmAction({
      title: "Откат статуса",
      message: `Вернуть статус в «${clientStatusConfig[target]?.label || target}»?`,
      action: async () => {
        try {
          await updateOrderStatus(order.id, { status: target });
          onRefresh();
        } catch {}
      },
    });
  }

  return (
    <>
      <ConfirmDialog
        open={!!confirmAction}
        title={confirmAction?.title ?? ""}
        message={confirmAction?.message ?? ""}
        danger={confirmAction?.danger}
        onConfirm={() => { confirmAction?.action(); setConfirmAction(null); }}
        onCancel={() => setConfirmAction(null)}
      />
      <div className="mt-auto pt-3 border-t border-gray-100 space-y-2">
        {/* Property type */}
        {order.propertyType && (
          <div className="text-[11px] text-gray-500">
            {order.propertyType}
          </div>
        )}
        {/* Service + Price */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-700">
            {order.serviceTitle}{order.areaValue ? ` · ${order.areaValue} м²` : ""}
          </span>
          <div className="flex items-center gap-2">
            {/* Discount badge — only when user explicitly set lower price */}
            {discountPercent !== null && discountPercent > 0 && (
              <span className="inline-flex items-center rounded-full bg-green-50 px-1.5 py-0.5 text-[10px] font-medium text-green-600">
                −{discountPercent}%
              </span>
            )}
            <span className="text-sm font-bold text-accent">
              {order.quotedPrice ? formatPrice(order.quotedPrice) : "—"}
            </span>
          </div>
        </div>
        {/* Actions */}
        <div className="flex items-center gap-1.5">
        {/* Main action */}
        {canProcess ? (
          <button
            onClick={(e) => { e.stopPropagation(); onProcess(); }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Обработка
          </button>
        ) : forward ? (
          <button
            onClick={handleForward}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${forward.color}`}
          >
            {forward.label}
          </button>
        ) : null}

        {/* Communication */}
        {order.customerPhone && (
          <a
            href={`tel:${order.customerPhone}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center justify-center rounded-lg px-2.5 py-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <Phone className="h-4 w-4" />
          </a>
        )}
        {order.telegramUsername && (
          <a
            href={telegramUrl(order.telegramUsername)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center justify-center rounded-lg px-2.5 py-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <TelegramIcon className="h-4 w-4" />
          </a>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Danger actions */}
        {canRollback && (
          <button
            onClick={handleRollback}
            title={ROLLBACK_LABELS[order.status]}
            className="inline-flex items-center justify-center rounded-lg p-1.5 text-gray-400 hover:bg-amber-50 hover:text-amber-600 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      </div>
    </>
  );
}

function OrderCard({ order, filter, onClick, onProcess, onRefresh }: { order: Order; filter: string; onClick: () => void; onProcess: () => void; onRefresh: () => void }) {
  const isOverdue = filter === "callback" && order.nextFollowUpAt
    && new Date(order.nextFollowUpAt) < new Date();
  return (
    <div
      className={`group rounded-2xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-md cursor-pointer flex flex-col ${
        isOverdue ? "border-red-300" : "border-gray-100"
      }`}
      onClick={onClick}
    >
      {/* Row 1: Name + Phone + ID */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-sm font-semibold text-gray-900 truncate">{order.customerName}</span>
        <span className="text-xs text-gray-500 shrink-0">{order.customerPhone}</span>
        <span className="text-xs text-gray-400 shrink-0">#{shortId(order)}</span>
      </div>

      {/* Callback: nextFollowUpAt prominent */}
      {filter === "callback" && order.nextFollowUpAt && (
        <div className={`flex items-center gap-2 mb-3 px-3 py-2 rounded-lg text-sm font-medium ${
          isOverdue
            ? "bg-red-50 text-red-600"
            : "bg-amber-50 text-amber-700"
        }`}>
          <Phone className="h-4 w-4 shrink-0" />
          <span>{formatDateWords(order.nextFollowUpAt)}</span>
          {isOverdue && (
            <span className="ml-auto text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-600 px-1.5 py-0.5 rounded">
              Просрочено
            </span>
          )}
        </div>
      )}

      {/* Row 2: Date */}
      <div className="flex items-center justify-between gap-2 text-xs text-gray-500 mb-3">
        <span className="flex items-center gap-1">
          <Calendar className="h-3 w-3 shrink-0 text-gray-400" />
          {formatDateWords(order.scheduledStart)}
        </span>
      </div>

      {/* Row 3: Comment */}
      {order.comment && (
        <div className="mb-4 rounded-lg bg-blue-50 px-3 py-2 text-xs text-gray-800 whitespace-pre-wrap break-words leading-relaxed">
          {order.comment}
        </div>
      )}

      {/* Addons */}
      {order.addons && order.addons.length > 0 && (
        <div className="mb-4 grid grid-cols-3 gap-1.5">
          {order.addons.map((a, i) => (
            <span key={i} className="inline-flex items-center justify-center rounded-md bg-gray-50 px-2 py-1 text-[11px] font-medium text-gray-600 truncate">
              {additionalServiceNames[a.slug] || a.slug} ×{a.qty}
            </span>
          ))}
        </div>
      )}

      {/* Workers */}
      {order.workers && order.workers.length > 0 && (
        <div className="mb-2"><WorkerNames order={order} /></div>
      )}

      {/* Actions */}
      <CardActions
        order={order}
        onProcess={onProcess}
        onRefresh={onRefresh}
      />
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function OrdersBoard({ filter, subTabs, activeSubTab, onSubTabChange }: {
  filter: string;
  subTabs?: { id: string; label: string }[];
  activeSubTab?: string;
  onSubTabChange?: (id: string) => void;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>(() => {
    if (typeof window !== "undefined") return (localStorage.getItem(STORAGE_KEYS.SORT_BY) as SortBy) || "createdAt";
    return "createdAt";
  });
  const [sortDir, setSortDir] = useState<"desc" | "asc">(() => {
    if (typeof window !== "undefined") return (localStorage.getItem(STORAGE_KEYS.SORT_DIR) as "desc" | "asc") || "desc";
    return "desc";
  });

  // Persist sort state
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.SORT_BY, sortBy); }, [sortBy]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.SORT_DIR, sortDir); }, [sortDir]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [archiveTab, setArchiveTab] = useState<"all" | "completed" | "cancelled">("all");
  const [processOrder, setProcessOrder] = useState<Order | null>(null);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  const loadOrders = useCallback(async (isInitial = false) => {
    if (isInitial) setLoading(true);
    setError(null);
    try {
      // Fetch ALL pages to ensure complete filtering
      let allOrders: Order[] = [];
      let page = 1;
      let totalPages = 1;
      while (page <= totalPages) {
        const res = await getOrders({ page: String(page), limit: "100", sort: "createdAt:desc" });
        allOrders = allOrders.concat(res.data);
        totalPages = res.meta.totalPages;
        page++;
      }
      const allowed = statusFilterMap[filter];
      const filtered = allOrders.filter((o) => {
        if (!allowed.includes(o.status)) return false;
        if (filter === "new") {
          return o.callProcessStatus === CALL_PROCESS_STATUS.NEW;
        }
        if (filter === "callback") {
          return o.callProcessStatus === CALL_PROCESS_STATUS.CALLBACK;
        }
        if (filter === "archive") {
          if (archiveTab === "completed" && o.status !== ORDER_STATUS.COMPLETED) return false;
          if (archiveTab === "cancelled" && o.status !== ORDER_STATUS.CANCELLED) return false;
        }
        if (o.status === ORDER_STATUS.NEW && o.callProcessStatus === CALL_PROCESS_STATUS.NEW) return false;
        return true;
      });
      // For callback tab, sort by nextFollowUpAt ASC (earliest first)
      if (filter === "callback") {
        filtered.sort((a, b) => {
          const dateA = a.nextFollowUpAt ? new Date(a.nextFollowUpAt).getTime() : Infinity;
          const dateB = b.nextFollowUpAt ? new Date(b.nextFollowUpAt).getTime() : Infinity;
          return dateA - dateB;
        });
      }
      // For confirmed tab, sort by status priority (CONFIRMED first, then IN_PROGRESS)
      if (filter === "confirmed") {
        const statusPriority: Record<string, number> = { [ORDER_STATUS.CONFIRMED]: 0, [ORDER_STATUS.IN_PROGRESS]: 1 };
        filtered.sort((a, b) => (statusPriority[a.status] ?? 2) - (statusPriority[b.status] ?? 2));
      }
      setOrders(filtered);
    } catch (err: any) {
      console.error("Failed to load orders:", err);
      if (err?.status === 401) {
        clearAuthSession();
        window.location.reload();
        return;
      }
      if (isInitial) {
        setError("Не удалось загрузить заказы. Проверьте подключение к серверу.");
        setOrders([]);
      }
    } finally {
      setLoading(false);
    }
  }, [filter, archiveTab]);

  useEffect(() => { loadOrders(true); }, [loadOrders]);

  // ─── Auto-refresh: poll every 15s when tab is visible ──────────────────
  useEffect(() => {
    let active = true;
    const interval = setInterval(() => {
      if (document.hidden) return; // skip if tab is not visible
      if (!active) return;
      loadOrders(); // silent refresh (no loading spinner)
    }, 15_000);
    return () => { active = false; clearInterval(interval); };
  }, [loadOrders]);

  // Sync detailOrder and processOrder with refreshed orders list
  useEffect(() => {
    if (detailOrder) {
      const updated = orders.find((o) => o.id === detailOrder.id);
      if (updated) setDetailOrder(updated);
    }
    if (processOrder) {
      const updated = orders.find((o) => o.id === processOrder.id);
      if (updated) setProcessOrder(updated);
    }
  }, [orders, detailOrder?.id, processOrder?.id]);

  const filteredOrders = useMemo(() => {
    let result = orders;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (o) =>
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q) ||
          (o.displayId && o.displayId.toLowerCase().includes(q))
      );
    }
    result.sort((a, b) => {
      const dateA = new Date(sortBy === "scheduledStart" ? a.scheduledStart : a.createdAt).getTime();
      const dateB = new Date(sortBy === "scheduledStart" ? b.scheduledStart : b.createdAt).getTime();
      return sortDir === "desc" ? dateB - dateA : dateA - dateB;
    });
    return result;
  }, [orders, search, sortBy, sortDir]);

  const handleRefresh = () => loadOrders();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl bg-white py-20 shadow-sm">
        <p className="text-sm text-gray-500">{error}</p>
        <button onClick={handleRefresh} className="rounded-full bg-gray-100 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-200 transition-colors">
          Попробовать снова
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header — all controls in one row */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Sub-tabs */}
        {subTabs && subTabs.map((sub) => (
          <button
            key={sub.id}
            onClick={() => onSubTabChange?.(sub.id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200 ${
              activeSubTab === sub.id
                ? "bg-accent text-white shadow-sm"
                : "bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700"
            }`}
          >
            {sub.label}
          </button>
        ))}

        <div className="h-5 w-px bg-gray-200 mx-1 hidden sm:block" />

        {/* Archive sub-filters */}
        {filter === "archive" && (
          <>
            {([
              { id: "all" as const, label: "Все" },
              { id: "completed" as const, label: "Выполненные" },
              { id: "cancelled" as const, label: "Отменённые" },
            ]).map((sub) => (
              <button
                key={sub.id}
                onClick={() => setArchiveTab(sub.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                  archiveTab === sub.id
                    ? "bg-accent text-white shadow-sm"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700"
                }`}
              >
                {sub.label}
              </button>
            ))}
            <div className="h-5 w-px bg-gray-200 mx-1 hidden sm:block" />
          </>
        )}

        {/* Search */}
        <div className="relative flex-1 min-w-[160px] sm:w-56">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Поиск..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Sort by creation date */}
        <button
          onClick={() => {
            if (sortBy === "createdAt") {
              setSortDir((d) => d === "desc" ? "asc" : "desc");
            } else {
              setSortBy("createdAt");
              setSortDir("desc");
            }
          }}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            sortBy === "createdAt"
              ? "border-accent bg-blue-50 text-accent"
              : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-700"
          }`}
        >
          Заявка
          {sortBy === "createdAt" && (sortDir === "desc" ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
        </button>

        {/* Sort by cleaning date */}
        <button
          onClick={() => {
            if (sortBy === "scheduledStart") {
              setSortDir((d) => d === "desc" ? "asc" : "desc");
            } else {
              setSortBy("scheduledStart");
              setSortDir("desc");
            }
          }}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            sortBy === "scheduledStart"
              ? "border-accent bg-blue-50 text-accent"
              : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-700"
          }`}
        >
          Уборка
          {sortBy === "scheduledStart" && (sortDir === "desc" ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
        </button>

        {/* Add order */}
        <button
          onClick={() => setShowAddForm(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Добавить заявку</span>
        </button>
      </div>

      {/* Empty state */}
      {filteredOrders.length === 0 && !search && (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white py-16 shadow-sm">
          <User className="h-10 w-10 text-gray-300" />
          <p className="text-sm text-gray-500">{filter === "new" ? "Новых заявок нет" : filter === "confirmed" ? "Принятых заявок нет" : filter === "archive" ? "Архив пуст" : filter === "callback" ? "Заявок на перезвон нет" : filter === "cancelled" ? "Отменённых заявок нет" : "Заказов в работе нет"}</p>
        </div>
      )}

      {filteredOrders.length === 0 && search && (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white py-16 shadow-sm">
          <Search className="h-10 w-10 text-gray-300" />
          <p className="text-sm text-gray-500">Ничего не найдено по запросу «{search}»</p>
        </div>
      )}

      {/* Card view */}
      {filteredOrders.length > 0 && (
        <div className="space-y-4">
          {filter === "confirmed" ? (
            <>
              {/* CONFIRMED group */}
              {filteredOrders.some((o) => o.status === ORDER_STATUS.CONFIRMED) && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2 px-1">Принята ({filteredOrders.filter((o) => o.status === ORDER_STATUS.CONFIRMED).length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filteredOrders.filter((o) => o.status === ORDER_STATUS.CONFIRMED).map((order) => (
                      <OrderCard key={order.id} order={order} filter={filter} onClick={() => setDetailOrder(order)} onProcess={() => setProcessOrder(order)} onRefresh={handleRefresh} />
                    ))}
                  </div>
                </div>
              )}
              {/* IN_PROGRESS group */}
              {filteredOrders.some((o) => o.status === ORDER_STATUS.IN_PROGRESS) && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2 px-1">В работе ({filteredOrders.filter((o) => o.status === ORDER_STATUS.IN_PROGRESS).length})</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filteredOrders.filter((o) => o.status === ORDER_STATUS.IN_PROGRESS).map((order) => (
                      <OrderCard key={order.id} order={order} filter={filter} onClick={() => setDetailOrder(order)} onProcess={() => setProcessOrder(order)} onRefresh={handleRefresh} />
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredOrders.map((order) => (
                <OrderCard key={order.id} order={order} filter={filter} onClick={() => setDetailOrder(order)} onProcess={() => setProcessOrder(order)} onRefresh={handleRefresh} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <AnimatePresence>
        {showAddForm && (
          <AddOrderForm onClose={() => setShowAddForm(false)} onCreated={handleRefresh} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {processOrder && (
          <ProcessOrderModal
            order={processOrder}
            onClose={() => setProcessOrder(null)}
            onComplete={handleRefresh}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {detailOrder && (
          <OrderDetailPanel
            order={detailOrder}
            onClose={() => setDetailOrder(null)}
            onUpdated={handleRefresh}
            onProcess={(o) => { setDetailOrder(null); setProcessOrder(o); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
