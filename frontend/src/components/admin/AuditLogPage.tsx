"use client";

import { useState, useEffect, useCallback, Fragment } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  ChevronRight,
  Filter,
  RefreshCw,
  FileText,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { getAuditLogs, getOrders, getWorkers } from "@/lib/api/services";
import { formatDate, shortId, auditActionLabels, clientStatusConfig } from "@/lib/utils";
import { additionalServiceNames } from "@/constants/calculator-data";
import type { AuditLogEntry, Order, Worker } from "@/lib/types/order";
import { FIELD_LABELS, STATUS_LABELS, FIELD_STATUS_LABELS } from "@/lib/admin/labels";

interface MergedLog {
  id: string;
  createdAt: string;
  actorNames: string[];
  changes: Record<string, { before: unknown; after: unknown }>;
  actionLabels: string[];
}

interface OrderGroup {
  order: Order;
  logs: MergedLog[];
  lastActivity: string;
}

export function AuditLogPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchName, setSearchName] = useState("");
  const [searchActor, setSearchActor] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(50);

  const workerMap = new Map(workers.map((w) => [w.id, w.name]));

  const DATETIME_FIELDS = new Set(["scheduledStart", "scheduledEnd", "cleaningStartedAt", "cleaningFinishedAt", "nextFollowUpAt"]);
  const STATUS_FIELDS = new Set(["status", "callProcessStatus", "callStatus", "source"]);

  const formatVal = (field: string, val: unknown): string => {
    if (val === null || val === undefined) return "—";
    if (field === "workers" && Array.isArray(val)) {
      return val.map((id) => workerMap.get(String(id)) || String(id)).join(", ");
    }
    if (field === "addons") {
      try {
        const items = typeof val === "string" ? JSON.parse(val) : val;
        if (Array.isArray(items) && items.length > 0) {
          return items.map((a: any) => `${additionalServiceNames[a.slug] || a.slug} ×${a.qty}`).join(", ");
        }
        return "Нет";
      } catch { return String(val); }
    }
    if (DATETIME_FIELDS.has(field) && typeof val === "string") {
      try {
        return new Date(val).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
      } catch { return String(val); }
    }
    if (STATUS_FIELDS.has(field) && typeof val === "string") {
      return FIELD_STATUS_LABELS[field]?.[val] || STATUS_LABELS[val] || val;
    }
    return String(val);
  };

  const fetchAllPages = useCallback(async <T,>(
    fetcher: (params: Record<string, string>) => Promise<{ data: T[]; meta: { total: number; totalPages: number } }>,
    params: Record<string, string>,
  ): Promise<T[]> => {
    const all: T[] = [];
    let page = 1;
    while (true) {
      const result = await fetcher({ ...params, page: String(page), limit: "100" });
      all.push(...result.data);
      if (page >= result.meta.totalPages) break;
      page++;
    }
    return all;
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [allOrders, allLogs, allWorkers] = await Promise.all([
        fetchAllPages<Order>(getOrders as any, {}),
        fetchAllPages<AuditLogEntry>(getAuditLogs as any, { entityType: "order" }),
        getWorkers(true),
      ]);
      setOrders(allOrders);
      setLogs(allLogs);
      setWorkers(allWorkers);
      // Warn if dataset is very large
      if (allOrders.length > 500 || allLogs.length > 2000) {
        setError(`Загружено много данных (${allOrders.length} заявок, ${allLogs.length} записей). Для оптизации рекомендуется использовать фильтры по дате.`);
      }
    } catch (err: any) {
      console.error("Failed to load audit data:", err);
      setError("Не удалось загрузить журнал аудита.");
      setOrders([]);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, [fetchAllPages]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const orderMap = new Map(orders.map((o) => [o.id, o]));

  const filteredLogs = logs.filter((log) => {
    if (dateFrom && log.createdAt < dateFrom) return false;
    if (dateTo && log.createdAt > dateTo + "T23:59:59") return false;
    return true;
  });

  const grouped: OrderGroup[] = [];
  const logsByOrder = new Map<string, AuditLogEntry[]>();

  for (const log of filteredLogs) {
    if (log.entityType !== "order") continue;
    const existing = logsByOrder.get(log.entityId);
    if (existing) {
      existing.push(log);
    } else {
      logsByOrder.set(log.entityId, [log]);
    }
  }

  for (const [entityId, orderLogs] of logsByOrder) {
    const order = orderMap.get(entityId);
    if (!order) continue;

    const displayId = shortId(order);
    if (searchQuery && !displayId.toLowerCase().includes(searchQuery.toLowerCase())) {
      continue;
    }
    if (searchName && !order.customerName.toLowerCase().includes(searchName.toLowerCase())) {
      continue;
    }
    if (searchActor) {
      const q = searchActor.toLowerCase();
      const hasActor = orderLogs.some((l) => l.actorName?.toLowerCase().includes(q));
      if (!hasActor) continue;
    }

    orderLogs.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    // Group by minute
    const byMinute = new Map<string, MergedLog>();
    for (const log of orderLogs) {
      const minuteKey = log.createdAt.slice(0, 16); // "2026-08-01T05:27"
      const existing = byMinute.get(minuteKey);
      if (existing) {
        if (log.changes) {
          for (const [field, change] of Object.entries(log.changes)) {
            if (!existing.changes[field]) {
              existing.changes[field] = change;
            } else {
              existing.changes[field] = { before: existing.changes[field].before, after: change.after };
            }
          }
        }
        if (log.action && !existing.actionLabels.includes(auditActionLabels[log.action] || log.action)) {
          existing.actionLabels.push(auditActionLabels[log.action] || log.action);
        }
        if (log.actorName && !existing.actorNames.includes(log.actorName)) {
          existing.actorNames.push(log.actorName);
        }
      } else {
        byMinute.set(minuteKey, {
          id: log.id,
          createdAt: log.createdAt,
          actorNames: log.actorName ? [log.actorName] : [],
          changes: log.changes ? { ...log.changes } : {},
          actionLabels: [auditActionLabels[log.action] || log.action],
        });
      }
    }

    const merged = Array.from(byMinute.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    grouped.push({
      order,
      logs: merged,
      lastActivity: merged[0]?.createdAt || "",
    });
  }

  grouped.sort((a, b) => b.lastActivity.localeCompare(a.lastActivity));

  const selectedGroup = selectedOrderId
    ? grouped.find((g) => g.order.id === selectedOrderId)
    : null;

  const formatChangeValue = (val: unknown): string => {
    if (val === null || val === undefined) return "—";
    if (typeof val === "object") return JSON.stringify(val);
    return String(val);
  };

  if (selectedGroup) {
    const order = selectedGroup.order;
    const displayId = shortId(order);
    const statusCfg = clientStatusConfig[order.status];

    return (
      <div className="space-y-6">
        {/* Header with back button */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setSelectedOrderId(null);
                setExpandedLogId(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Назад
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <FileText className="h-6 w-6 text-accent" />
                Заявка {displayId}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                {order.customerName} · {order.customerPhone}
                {statusCfg && (
                  <span className={`ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusCfg.bg} ${statusCfg.color}`}>
                    {statusCfg.label}
                  </span>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Обновить
          </button>
        </div>

        {/* Logs for this order */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="h-8 w-8 animate-spin text-accent" />
            </div>
          ) : selectedGroup.logs.length === 0 ? (
            <div className="py-16 text-center text-sm text-gray-400">
              Записи не найдены
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    <th className="px-5 py-3 w-8" />
                    <th className="px-5 py-3">Дата</th>
                    <th className="px-5 py-3">Действие</th>
                    <th className="px-5 py-3">Кто</th>
                    <th className="px-5 py-3">Что изменилось</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedGroup.logs.map((log) => {
                    const isExpanded = expandedLogId === log.id;
                    const changeCount = log.changes
                      ? Object.keys(log.changes).length
                      : 0;
                    return (
                      <Fragment key={log.id}>
                        <tr
                          onClick={() =>
                            setExpandedLogId((prev) =>
                              prev === log.id ? null : log.id
                            )
                          }
                          className="border-b border-gray-50 hover:bg-gray-50/50 cursor-pointer transition-colors"
                        >
                          <td className="px-5 py-4 text-gray-400">
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </td>
                          <td className="px-5 py-4 text-gray-600 whitespace-nowrap">
                            {formatDate(log.createdAt)}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-1">
                              {log.actionLabels.map((label, i) => (
                                <span key={i} className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-700">
                                  {label}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-gray-600">
                            {log.actorNames.length > 0
                              ? log.actorNames.length === 1
                                ? log.actorNames[0]
                                : `${log.actorNames[0]} (${log.actorNames.length})`
                              : "—"}
                          </td>
                          <td className="px-5 py-4 text-gray-500">
                            {changeCount > 0
                              ? `${changeCount} пол${changeCount === 1 ? "е" : "ей"}`
                              : "—"}
                          </td>
                        </tr>
                        <AnimatePresence>
                          {isExpanded && log.changes && (
                            <tr>
                              <td colSpan={5} className="p-0">
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="overflow-hidden"
                                >
                                  <div className="bg-gray-50 px-5 py-4 space-y-2">
                                    {Object.entries(log.changes).map(
                                      ([field, change]) => (
                                        <div
                                          key={field}
                                          className="flex items-start gap-3 text-sm"
                                        >
                                          <span className="font-medium text-gray-700 min-w-[140px]">
                                            {FIELD_LABELS[field] || field}
                                          </span>
                                          <span className="text-red-500">
                                            {formatVal(field, change.before)}
                                          </span>
                                          <span className="text-gray-400">→</span>
                                          <span className="text-green-600">
                                            {formatVal(field, change.after)}
                                          </span>
                                        </div>
                                      )
                                    )}
                                  </div>
                                </motion.div>
                              </td>
                            </tr>
                          )}
                        </AnimatePresence>
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Журнал аудита</h2>
          <p className="text-sm text-gray-500 mt-1">
            История изменений по заявкам
          </p>
        </div>
        <button
          onClick={() => loadData()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
          />
          Обновить
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-4">
          <Filter className="h-4 w-4" />
          Фильтры
        </div>
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-gray-500 mb-1">
              Поиск по номеру заявки
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Например: LQ2243"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-gray-500 mb-1">
              Имя клиента
            </label>
            <input
              type="text"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="Например: Иван"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs text-gray-500 mb-1">
              Кто редактировал
            </label>
            <input
              type="text"
              value={searchActor}
              onChange={(e) => setSearchActor(e.target.value)}
              placeholder="Например: Петров"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs text-gray-500 mb-1">
              Дата от
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>
          <div className="flex-1 min-w-[160px]">
            <label className="block text-xs text-gray-500 mb-1">
              Дата до
            </label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-accent/40"
            />
          </div>
        </div>
      </div>

      {/* Orders list */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent" />
          </div>
        ) : error ? (
          <div className="py-16 text-center text-sm text-red-500">{error}</div>
        ) : grouped.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-400">
            Записи не найдены
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {grouped.slice(0, visibleCount).map((group) => {
              const displayId = shortId(group.order);
              const statusCfg = clientStatusConfig[group.order.status];
              return (
                <button
                  key={group.order.id}
                  onClick={() => {
                    setSelectedOrderId(group.order.id);
                    setExpandedLogId(null);
                  }}
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50/50 transition-colors text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-accent/10 text-accent">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900">
                          {displayId}
                        </span>
                        {statusCfg && (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${statusCfg.bg} ${statusCfg.color}`}
                          >
                            {statusCfg.label}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {group.order.customerName} ·{" "}
                        {group.order.customerPhone}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-700">
                        {group.logs.length}{" "}
                        {group.logs.length === 1
                          ? "запись"
                          : group.logs.length < 5
                            ? "записи"
                            : "записей"}
                      </p>
                      <p className="text-xs text-gray-400">
                        {formatDate(group.lastActivity)}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>
                </button>
              );
            })}
            {grouped.length > visibleCount && (
              <div className="p-4 text-center">
                <button
                  onClick={() => setVisibleCount((prev) => prev + 50)}
                  className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200 transition-colors"
                >
                  Показать ещё ({grouped.length - visibleCount} осталось)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
