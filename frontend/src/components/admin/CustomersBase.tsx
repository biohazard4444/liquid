"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import {
  Download, Search, ChevronLeft, ChevronRight, X, RefreshCw,
  AlertCircle, ExternalLink, Columns,
} from "lucide-react";
import { getOrders } from "@/lib/api/services";
import { clearAuthSession } from "@/lib/admin/auth";
import {
  formatDate, shortId, formatPrice, clientStatusConfig,
  sourceLabels,
} from "@/lib/utils";
import { telegramUrl } from "@/constants/contacts";
import { serviceNames, additionalServiceNames } from "@/constants/calculator-data";
import { DEFAULT_PAGE_SIZE } from "@/constants/ui";
import type { Order } from "@/lib/types/order";
import { OrderDetailPanel } from "./OrderDetailPanel";
import { FinanceDashboard } from "./FinanceDashboard";

const COLUMNS_KEY = "liquid_customers_columns";

// ─── Column definitions ─────────────────────────────────────────────────────

interface ColDef {
  id: string;
  label: string;
  defaultVisible: boolean;
}

const ALL_COLUMNS: ColDef[] = [
  { id: "idx", label: "№", defaultVisible: true },
  { id: "displayId", label: "ID", defaultVisible: true },
  { id: "createdAt", label: "Дата Заявки", defaultVisible: true },
  { id: "source", label: "Источник", defaultVisible: true },
  { id: "customerName", label: "Клиент", defaultVisible: true },
  { id: "customerPhone", label: "Телефон", defaultVisible: true },
  { id: "customerEmail", label: "Email", defaultVisible: false },
  { id: "telegramUsername", label: "Telegram", defaultVisible: false },
  { id: "serviceSlug", label: "Услуга", defaultVisible: true },
  { id: "areaValue", label: "м²", defaultVisible: false },
  { id: "quotedPrice", label: "Сумма", defaultVisible: true },
  { id: "income", label: "Доходы", defaultVisible: false },
  { id: "addons", label: "Доп. услуги", defaultVisible: true },
  { id: "scheduledStart", label: "Дата уборки", defaultVisible: true },
  { id: "addressLine1", label: "Адрес", defaultVisible: false },
  { id: "comment", label: "Комментарий", defaultVisible: true },
  { id: "managerNotes", label: "Заметки менеджера", defaultVisible: false },
  { id: "status", label: "Статус", defaultVisible: true },
  { id: "workers", label: "Исполнители", defaultVisible: false },
  { id: "orderCount", label: "Заказов", defaultVisible: false },
  { id: "propertyType", label: "Тип объекта", defaultVisible: false },
  { id: "sourceDetail", label: "Детал. источника", defaultVisible: false },
  { id: "cancelReason", label: "Причина отмены", defaultVisible: false },
  { id: "reviewRating", label: "Оценка", defaultVisible: false },
  { id: "cleaningStartedAt", label: "Начало уборки", defaultVisible: false },
  { id: "cleaningFinishedAt", label: "Конец уборки", defaultVisible: false },
];

function getDefaultColumns(): string[] {
  return ALL_COLUMNS.filter((c) => c.defaultVisible).map((c) => c.id);
}

function calcNetIncome(order: Order): number {
  const price = Number(order.quotedPrice) || 0;
  let workerPay = 0;
  for (const w of order.workers ?? []) {
    const val = Number(w.payValue) || 0;
    if (w.payType === "percent") {
      workerPay += price * (val / 100);
    } else {
      workerPay += val;
    }
  }
  return Math.round(price - workerPay);
}

function loadVisibleColumns(): string[] {
  if (typeof window === "undefined") return getDefaultColumns();
  try {
    const stored = localStorage.getItem(COLUMNS_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return getDefaultColumns();
}

// ─── Excel Export (all columns) ─────────────────────────────────────────────

async function exportToExcel(orders: Order[], phoneCounts: Record<string, number>) {
  const ExcelJS = (await import("exceljs")).default;
  const rows = orders.map((order, i) => ({
    "№": i + 1,
    ID: order.displayId || shortId(order),
    "Дата Заявки": formatDate(order.createdAt),
    Источник: sourceLabels[order.source] || order.source,
    Клиент: order.customerName,
    Телефон: order.customerPhone,
    Email: order.customerEmail || "",
    Telegram: order.telegramUsername ? `@${order.telegramUsername}` : "",
    Услуга: serviceNames[order.serviceSlug] || order.serviceTitle,
    "м²": order.areaValue || "",
    Сумма: order.quotedPrice ? Number(order.quotedPrice) : "",
    Доходы: calcNetIncome(order),
    "Доп. услуги": (order.addons ?? []).map((a) => {
      const name = additionalServiceNames[a.slug] || a.slug;
      return `${name} ×${a.qty}`;
    }).join(", "),
    "Дата уборки": order.scheduledStart ? formatDate(order.scheduledStart) : "",
    Адрес: [order.addressLine1, order.city].filter(Boolean).join(", "),
    Комментарий: order.comment || "",
    "Заметки менеджера": order.managerNotes || "",
    Статус: clientStatusConfig[order.status]?.label || order.status,
    Исполнители: (order.workers ?? []).map((w) => w.name).join(", "),
    "Заказов": phoneCounts[order.customerPhone] ?? 0,
    "Тип объекта": order.propertyType || "",
    "Детал. источника": order.sourceDetail || "",
    "Причина отмены": order.cancelReason || "",
    "Оценка": order.reviewRating ?? "",
    "Отзыв": order.reviewComment || "",
    "Начало уборки": order.cleaningStartedAt ? formatDate(order.cleaningStartedAt) : "",
    "Конец уборки": order.cleaningFinishedAt ? formatDate(order.cleaningFinishedAt) : "",
  }));

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Клиентская база");

  // Add headers
  const headers = Object.keys(rows[0] || {});
  ws.addRow(headers);

  // Style header row
  ws.getRow(1).font = { bold: true };

  // Set column widths
  ws.columns = [
    { width: 4 }, { width: 8 }, { width: 16 }, { width: 14 }, { width: 22 },
    { width: 18 }, { width: 24 }, { width: 16 }, { width: 18 }, { width: 6 },
    { width: 12 }, { width: 30 }, { width: 16 }, { width: 35 }, { width: 25 },
    { width: 25 }, { width: 14 }, { width: 20 }, { width: 8 }, { width: 14 },
    { width: 16 }, { width: 16 }, { width: 8 }, { width: 16 }, { width: 16 },
    { width: 10 },
  ];

  // Add data rows
  for (const row of rows) {
    ws.addRow(Object.values(row));
  }

  // Download
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `liquid_klienty_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Skeleton ───────────────────────────────────────────────────────────────

function TableSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <div className="p-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className={`flex items-center gap-3 py-2 ${i < 7 ? "border-b border-gray-100" : ""}`}>
            {Array.from({ length: 7 }).map((_, j) => (
              <div key={j} className="h-3 animate-pulse rounded bg-gray-100" style={{ width: `${60 + Math.random() * 40}px` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export function CustomersBase({ subTab, subTabs, activeSubTab, onSubTabChange }: {
  subTab: string;
  subTabs: { id: string; label: string }[];
  activeSubTab: string;
  onSubTabChange: (id: string) => void;
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Column visibility
  const [visibleColumns, setVisibleColumns] = useState<string[]>(loadVisibleColumns);
  const [showColumnPicker, setShowColumnPicker] = useState(false);

  // Sorting
  const [sortCol, setSortCol] = useState<string>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // Detail panel
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Column picker outside-click
  const columnPickerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!showColumnPicker) return;
    const handler = (e: MouseEvent) => {
      if (columnPickerRef.current && !columnPickerRef.current.contains(e.target as Node)) {
        setShowColumnPicker(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [showColumnPicker]);

  // Load orders
  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const allOrders: Order[] = [];
      let page = 1;
      while (true) {
        const result = await getOrders({ page: String(page), limit: "100" });
        allOrders.push(...result.data);
        if (page >= result.meta.totalPages) break;
        page++;
      }
      const sorted = allOrders.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setOrders(sorted);
      if (sorted.length > 500) {
        setError(`Загружено ${sorted.length} заказов. Для оптимизации рекомендуется использовать фильтры.`);
      }
    } catch (err: any) {
      console.error("Failed to load orders:", err);
      if (err?.status === 401) {
        clearAuthSession();
        window.location.reload();
        return;
      }
      setError("Не удалось загрузить заказы. Проверьте подключение к серверу.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  // Compute repeat customer counts
  const phoneCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach((o) => { counts[o.customerPhone] = (counts[o.customerPhone] || 0) + 1; });
    return counts;
  }, [orders]);

  // Persist column visibility
  useEffect(() => {
    try { localStorage.setItem(COLUMNS_KEY, JSON.stringify(visibleColumns)); } catch {}
  }, [visibleColumns]);

  // Filter orders
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (sourceFilter !== "all" && order.source !== sourceFilter) return false;
      if (dateFrom) {
        const orderDate = new Date(order.createdAt);
        if (orderDate < new Date(dateFrom)) return false;
      }
      if (dateTo) {
        const orderDate = new Date(order.createdAt);
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        if (orderDate > toDate) return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          order.customerName.toLowerCase().includes(q) ||
          order.customerPhone.includes(q) ||
          (order.customerEmail || "").toLowerCase().includes(q) ||
          (order.displayId || "").toLowerCase().includes(q) ||
          (order.addressLine1 || "").toLowerCase().includes(q) ||
          (order.comment || "").toLowerCase().includes(q) ||
          (order.workers ?? []).some((w) => w.name.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [orders, statusFilter, sourceFilter, dateFrom, dateTo, searchQuery]);

  // Sort
  const sortedOrders = useMemo(() => {
    const arr = [...filteredOrders];
    arr.sort((a, b) => {
      let av: any, bv: any;
      switch (sortCol) {
        case "idx": av = a.createdAt; bv = b.createdAt; break;
        case "displayId": av = a.displayId; bv = b.displayId; break;
        case "createdAt": av = a.createdAt; bv = b.createdAt; break;
        case "source": av = a.source; bv = b.source; break;
        case "customerName": av = a.customerName; bv = b.customerName; break;
        case "customerPhone": av = a.customerPhone; bv = b.customerPhone; break;
        case "customerEmail": av = a.customerEmail || ""; bv = b.customerEmail || ""; break;
        case "telegramUsername": av = a.telegramUsername || ""; bv = b.telegramUsername || ""; break;
        case "serviceSlug": av = a.serviceTitle; bv = b.serviceTitle; break;
        case "areaValue": av = a.areaValue || 0; bv = b.areaValue || 0; break;
        case "quotedPrice": av = Number(a.quotedPrice) || 0; bv = Number(b.quotedPrice) || 0; break;
        case "income": av = calcNetIncome(a); bv = calcNetIncome(b); break;
        case "scheduledStart": av = a.scheduledStart || ""; bv = b.scheduledStart || ""; break;
        case "addressLine1": av = a.addressLine1 || ""; bv = b.addressLine1 || ""; break;
        case "comment": av = a.comment || ""; bv = b.comment || ""; break;
        case "managerNotes": av = a.managerNotes || ""; bv = b.managerNotes || ""; break;
        case "status": av = a.status; bv = b.status; break;
        case "workers": av = (a.workers ?? []).map((w) => w.name).join(", "); bv = (b.workers ?? []).map((w) => w.name).join(", "); break;
        case "orderCount": av = phoneCounts[a.customerPhone] || 0; bv = phoneCounts[b.customerPhone] || 0; break;
        case "propertyType": av = a.propertyType || ""; bv = b.propertyType || ""; break;
        case "sourceDetail": av = a.sourceDetail || ""; bv = b.sourceDetail || ""; break;
        case "cancelReason": av = a.cancelReason || ""; bv = b.cancelReason || ""; break;
        case "reviewRating": av = a.reviewRating ?? -1; bv = b.reviewRating ?? -1; break;
        case "cleaningStartedAt": av = a.cleaningStartedAt || ""; bv = b.cleaningStartedAt || ""; break;
        case "cleaningFinishedAt": av = a.cleaningFinishedAt || ""; bv = b.cleaningFinishedAt || ""; break;
        default: av = a.createdAt; bv = b.createdAt;
      }
      if (typeof av === "string" && typeof bv === "string") {
        return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortDir === "asc" ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
    return arr;
  }, [filteredOrders, sortCol, sortDir, phoneCounts]);

  // Pagination
  const totalPages = Math.ceil(sortedOrders.length / DEFAULT_PAGE_SIZE);
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * DEFAULT_PAGE_SIZE;
    return sortedOrders.slice(start, start + DEFAULT_PAGE_SIZE);
  }, [sortedOrders, currentPage]);

  useEffect(() => { setCurrentPage(1); }, [searchQuery, statusFilter, sourceFilter, dateFrom, dateTo, sortCol, sortDir]);

  const clearFilters = () => {
    setSearchQuery(""); setStatusFilter("all"); setSourceFilter("all"); setDateFrom(""); setDateTo("");
  };

  const hasActiveFilters = searchQuery || statusFilter !== "all" || sourceFilter !== "all" || dateFrom || dateTo;

  const toggleColumn = (colId: string) => {
    setVisibleColumns((prev) =>
      prev.includes(colId) ? prev.filter((id) => id !== colId) : [...prev, colId]
    );
  };

  const isColVisible = (colId: string) => visibleColumns.includes(colId);

  // ─── Render cell by column id ────────────────────────────────────────────

  const renderCell = (order: Order, colId: string, globalIndex: number) => {
    const cfg = clientStatusConfig[order.status];
    switch (colId) {
      case "idx": return <td className="whitespace-nowrap px-2 py-1 text-gray-500">{globalIndex + 1}</td>;
      case "displayId": return <td className="whitespace-nowrap px-2 font-mono text-xs text-gray-700">{shortId(order)}</td>;
      case "createdAt": return <td className="whitespace-nowrap px-2 py-1 text-gray-600">{formatDate(order.createdAt)}</td>;
      case "source": return (
        <td className="whitespace-nowrap px-2 py-1">
          <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
            order.source === "PHONE" ? "bg-amber-50 text-amber-700"
              : order.source === "BOT" ? "bg-green-50 text-green-700"
              : "bg-blue-50 text-blue-700"
          }`}>{sourceLabels[order.source] || order.source}</span>
        </td>
      );
      case "customerName": return <td className="whitespace-nowrap px-2 py-1 font-medium text-gray-900">{order.customerName}</td>;
      case "customerPhone": return (
        <td className="whitespace-nowrap px-2 py-1">
          <a href={`tel:${order.customerPhone.replace(/\D/g, "")}`} className="text-blue-600 hover:underline" onClick={(e) => e.stopPropagation()}>
            {order.customerPhone}
          </a>
        </td>
      );
      case "customerEmail": return <td className="whitespace-nowrap px-2 py-1 text-gray-600">{order.customerEmail || "—"}</td>;
      case "telegramUsername": return (
        <td className="whitespace-nowrap px-2 py-1">
          {order.telegramUsername ? (
            <a href={telegramUrl(order.telegramUsername)} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-blue-500 hover:underline" onClick={(e) => e.stopPropagation()}>
              @{order.telegramUsername} <ExternalLink className="h-2.5 w-2.5" />
            </a>
          ) : <span className="text-gray-400">—</span>}
        </td>
      );
      case "serviceSlug": return <td className="whitespace-nowrap px-2 py-1 text-gray-700">{serviceNames[order.serviceSlug] || order.serviceTitle}</td>;
      case "areaValue": return <td className="whitespace-nowrap px-2 py-1 text-right text-gray-600">{order.areaValue || ""}</td>;
      case "quotedPrice": return <td className="whitespace-nowrap px-2 py-1 text-right font-medium text-gray-900">{formatPrice(order.quotedPrice)}</td>;
      case "income": return <td className="whitespace-nowrap px-2 py-1 text-right font-medium text-green-700">{formatPrice(calcNetIncome(order), false)}</td>;
      case "addons": return (
        <td className="max-w-[200px] truncate px-2 py-1 text-gray-600" title={
          (order.addons ?? []).map((a) => `${additionalServiceNames[a.slug] || a.slug} ×${a.qty}`).join(", ")
        }>
          {(order.addons ?? []).length > 0
            ? order.addons!.map((a) => `${additionalServiceNames[a.slug] || a.slug} ×${a.qty}`).join(", ")
            : "—"}
        </td>
      );
      case "scheduledStart": return (
        <td className="whitespace-nowrap px-2 py-1 text-gray-600">
          {order.scheduledStart ? formatDate(order.scheduledStart) : "—"}
        </td>
      );
      case "addressLine1": return (
        <td className="max-w-[200px] truncate px-2 py-1 text-gray-600"
          title={[order.addressLine1, order.city].filter(Boolean).join(", ") || ""}>
          {[order.addressLine1, order.city].filter(Boolean).join(", ") || "—"}
        </td>
      );
      case "comment": return (
        <td className="max-w-[150px] truncate px-2 py-1 text-gray-500" title={order.comment || ""}>
          {order.comment || "—"}
        </td>
      );
      case "managerNotes": return (
        <td className="max-w-[180px] truncate px-2 py-1 text-gray-600" title={order.managerNotes || ""}>
          {order.managerNotes || "—"}
        </td>
      );
      case "status": return (
        <td className="whitespace-nowrap px-2 py-1">
          <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${cfg?.bg || "bg-gray-100"} ${cfg?.color || "text-gray-600"}`}>
            {cfg?.label || order.status}
          </span>
        </td>
      );
      case "workers": return (
        <td className="max-w-[150px] truncate px-2 py-1 text-gray-600" title={(order.workers ?? []).map((w) => w.name).join(", ")}>
          {(order.workers ?? []).map((w) => w.name).join(", ") || "—"}
        </td>
      );
      case "orderCount": {
        const count = phoneCounts[order.customerPhone] ?? 0;
        return (
          <td className="whitespace-nowrap px-2 py-1 text-gray-600">
            <span className={count > 1 ? "font-medium text-green-700" : ""}>{count}</span>
          </td>
        );
      }
      case "propertyType": return (
        <td className="whitespace-nowrap px-2 py-1 text-gray-600">{order.propertyType || "—"}</td>
      );
      case "sourceDetail": return (
        <td className="max-w-[150px] truncate px-2 py-1 text-gray-600" title={order.sourceDetail || ""}>
          {order.sourceDetail || "—"}
        </td>
      );
      case "cancelReason": return (
        <td className="max-w-[180px] break-words px-2 py-1 text-gray-600">
          {order.cancelReason || "—"}
        </td>
      );
      case "reviewRating": return (
        <td className="whitespace-nowrap px-2 py-1 text-gray-600">
          {order.reviewRating != null
            ? <span className="text-amber-500">{"★".repeat(order.reviewRating)}{"☆".repeat(5 - order.reviewRating)}</span>
            : "—"}
        </td>
      );
      case "cleaningStartedAt": return (
        <td className="whitespace-nowrap px-2 py-1 text-gray-600">
          {order.cleaningStartedAt ? formatDate(order.cleaningStartedAt) : "—"}
        </td>
      );
      case "cleaningFinishedAt": return (
        <td className="whitespace-nowrap px-2 py-1 text-gray-600">
          {order.cleaningFinishedAt ? formatDate(order.cleaningFinishedAt) : "—"}
        </td>
      );
      default: return <td className="px-2 py-1" />;
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Sub-tabs */}
      {subTabs.length > 0 && (
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          {subTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onSubTabChange(tab.id)}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                activeSubTab === tab.id
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {activeSubTab === "finance" ? (
        <FinanceDashboard />
      ) : (<>
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-medium text-gray-900">Клиентская база</h2>
          <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
            {filteredOrders.length} из {orders.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadOrders}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Обновить
          </button>

          {/* Column picker */}
          <div className="relative" ref={columnPickerRef}>
            <button onClick={() => setShowColumnPicker(!showColumnPicker)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
              <Columns className="h-3.5 w-3.5" /> Колонки
            </button>
            {showColumnPicker && (
              <div className="absolute right-0 top-full z-30 mt-1 w-56 rounded-xl border border-gray-200 bg-white p-2 shadow-lg">
                {ALL_COLUMNS.map((col) => (
                  <label key={col.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-gray-700 hover:bg-gray-50 cursor-pointer">
                    <input type="checkbox" checked={isColVisible(col.id)} onChange={() => toggleColumn(col.id)}
                      className="rounded border-gray-300 text-accent focus:ring-accent" />
                    {col.label}
                  </label>
                ))}
              </div>
            )}
          </div>

          <button onClick={() => exportToExcel(filteredOrders, phoneCounts)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition-all hover:bg-accent-hover active:scale-95">
            <Download className="h-3.5 w-3.5" /> Скачать Excel
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 bg-white p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Поиск по имени, телефону, email, ID, адресу, комментарию..."
            value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-white py-1.5 pl-8 pr-8 text-xs text-gray-900 placeholder:text-gray-400 transition-all focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400" />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 transition-all focus:border-blue-400 focus:outline-none">
          <option value="all">Все статусы</option>
          {Object.entries(clientStatusConfig).map(([key, val]) => (
            <option key={key} value={key}>{val.label}</option>
          ))}
        </select>

        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}
          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 transition-all focus:border-blue-400 focus:outline-none">
          <option value="all">Все источники</option>
          {Object.entries(sourceLabels).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700 transition-all focus:border-blue-400 focus:outline-none" />
          <span className="text-xs text-gray-400">—</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700 transition-all focus:border-blue-400 focus:outline-none" />
        </div>

        {hasActiveFilters && (
          <button onClick={clearFilters} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-600 transition-all hover:bg-gray-50">
            <X className="h-3 w-3" /> Сбросить
          </button>
        )}
      </div>

      {/* Table */}
      {loading ? <TableSkeleton /> : error ? (
        <div className="flex flex-col items-center gap-4 rounded-lg border border-gray-200 bg-white py-16">
          <AlertCircle className="h-10 w-10 text-red-400" />
          <p className="text-sm text-gray-600">{error}</p>
          <button onClick={loadOrders} className="inline-flex items-center gap-2 rounded-lg bg-gray-100 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-200">
            <RefreshCw className="h-3.5 w-3.5" /> Попробовать снова
          </button>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-gray-200 bg-white py-16">
          <Search className="h-8 w-8 text-gray-400" />
          <p className="text-sm text-gray-600">Ничего не найдено</p>
          <button onClick={clearFilters} className="text-xs text-blue-600 hover:underline">Сбросить фильтры</button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
            <table className="w-full border-collapse text-left text-[11px]">
              <thead>
                <tr className="sticky top-0 border-b border-gray-200 bg-gray-50">
                  {ALL_COLUMNS.filter((c) => isColVisible(c.id)).map((col) => (
                    <th key={col.id}
                      onClick={() => {
                        if (sortCol === col.id) setSortDir((d) => d === "asc" ? "desc" : "asc");
                        else { setSortCol(col.id); setSortDir("asc"); }
                      }}
                      className="whitespace-nowrap px-2 py-1.5 font-medium text-gray-500 cursor-pointer select-none hover:text-gray-700 transition-colors">
                      <span className="inline-flex items-center gap-1">
                        {col.label}
                        {sortCol === col.id && (
                          <span className="text-[10px]">{sortDir === "asc" ? "▲" : "▼"}</span>
                        )}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginatedOrders.map((order, i) => {
                  const globalIndex = (currentPage - 1) * DEFAULT_PAGE_SIZE + i;
                  const visibleCols = ALL_COLUMNS.filter((c) => isColVisible(c.id));
                  return (
                    <tr key={order.id} onClick={() => setSelectedOrder(order)}
                      className={`cursor-pointer border-b border-gray-100 transition-colors hover:bg-blue-50/30 ${i % 2 === 0 ? "bg-white" : "bg-gray-50/50"}`}>
                      {visibleCols.map((col) => (
                        <React.Fragment key={col.id}>{renderCell(order, col.id, globalIndex)}</React.Fragment>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2">
            <span className="text-xs text-gray-600">
              Показано {(currentPage - 1) * DEFAULT_PAGE_SIZE + 1}–{Math.min(currentPage * DEFAULT_PAGE_SIZE, sortedOrders.length)} из {sortedOrders.length}
            </span>
            <div className="flex items-center gap-2">
              <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs text-gray-600 transition-all hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                <ChevronLeft className="h-3.5 w-3.5" /> Назад
              </button>
              <span className="text-xs text-gray-600">{currentPage} / {totalPages}</span>
              <button onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs text-gray-600 transition-all hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed">
                Далее <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Detail Panel */}
      <AnimatePresence>
        {selectedOrder && (
          <OrderDetailPanel key={selectedOrder.id} order={selectedOrder} onClose={() => setSelectedOrder(null)} onUpdated={loadOrders} />
        )}
      </AnimatePresence>
      </>)}
    </div>
  );
}
