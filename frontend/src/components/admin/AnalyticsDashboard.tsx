"use client";

import { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import {
  ShoppingCart, DollarSign, Users, TrendingUp, Globe, Send, Phone,
  RefreshCw, Wallet, Star, HelpCircle, Ban, ChevronLeft, ChevronRight, ChevronDown, Loader2,
} from "lucide-react";
import { getOrders } from "@/lib/api/services";
import { getFinanceSummary } from "@/lib/api/finance";
import type { FinanceSummary } from "@/lib/api/finance";
import { api } from "@/lib/api/client";
import type { Order } from "@/lib/types/order";
import { formatPrice, sourceLabels, formatDate } from "@/lib/utils";
import { serviceNames } from "@/constants/calculator-data";
import { ACCENT_COLOR, CHART_PALETTE, SERVICE_COLORS, PT_COLORS, EXPENSE_COLORS, CHART_GREEN, CHART_RED, CHART_YELLOW, CHART_GRAY, CHART_BORDER } from "@/constants/colors";
import { ORDER_STATUS } from "@/constants/statuses";

const ReactECharts = dynamic(() => import("echarts-for-react"), { ssr: false });

// ─── Source display config ───────────────────────────────────────────────────

const extendedSourceLabels: Record<string, string> = {
  ...sourceLabels,
  UNKNOWN: "Не указано",
};

const sourceIcons: Record<string, React.ReactNode> = {
  WEBSITE: <Globe className="h-5 w-5" />,
  BOT: <Send className="h-5 w-5" />,
  PHONE: <Phone className="h-5 w-5" />,
  UNKNOWN: <HelpCircle className="h-5 w-5" />,
};

const sourceColors: Record<string, string> = {
  WEBSITE: "bg-accent/10 text-accent",
  BOT: "bg-green-50 text-green-600",
  PHONE: "bg-accent/10 text-accent",
  UNKNOWN: "bg-gray-50 text-gray-500",
};

const SOURCE_KEYS = ["WEBSITE", "BOT", "PHONE", "UNKNOWN"] as const;

function parsePrice(val: string | null): number {
  if (!val) return 0;
  const n = Number(val);
  return isNaN(n) ? 0 : n;
}

// BLOCK-34: Админ — дашборд аналитики (встраиваемый в сайдбар)
export function AnalyticsDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [finance, setFinance] = useState<FinanceSummary | null>(null);

  // Use backend analytics endpoint (returns all orders pre-computed)
  const loadOrders = async () => {
    setLoading(true);
    try {
      const [analytics, finData] = await Promise.all([
        api.get<{ orders: Order[] }>("/admin/analytics"),
        getFinanceSummary().catch(() => null),
      ]);
      setOrders(analytics.orders);
      if (finData) {
        setFinance(finData);
      }
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadOrders(); }, []);

  // ─── Date filter ─────────────────────────────────────────────────────────

  type FilterPeriod = "day" | "week" | "month" | "year" | "all";
  const [period, setPeriod] = useState<FilterPeriod>("all");
  const today = new Date();
  const [filterDate, setFilterDate] = useState(() => {
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  });
  const [filterWeek, setFilterWeek] = useState(() => {
    const now = new Date();
    const jan1 = new Date(now.getFullYear(), 0, 1);
    const days = Math.floor((now.getTime() - jan1.getTime()) / 86400000);
    const week = Math.ceil((days + jan1.getDay() + 1) / 7);
    return `${now.getFullYear()}-W${String(week).padStart(2, "0")}`;
  });
  const [filterMonth, setFilterMonth] = useState(() => {
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  });
  const [filterYear, setFilterYear] = useState(() => String(today.getFullYear()));

  // Re-fetch finance summary when period changes
  useEffect(() => {
    let cancelled = false;
    const computeDateRange = () => {
      if (period === "all") return undefined;
      const now = new Date();
      let from: Date;
      let to: Date;
      if (period === "day") {
        const [y, m, d] = filterDate.split("-").map(Number);
        from = new Date(y, m - 1, d, 0, 0, 0, 0);
        to = new Date(y, m - 1, d, 23, 59, 59, 999);
      } else if (period === "week") {
        const [yearStr, weekStr] = filterWeek.split("-W");
        const year = Number(yearStr);
        const week = Number(weekStr);
        const jan4 = new Date(year, 0, 4);
        const dayOfWeek = jan4.getDay();
        const mondayOfW1 = new Date(jan4);
        mondayOfW1.setDate(jan4.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
        from = new Date(mondayOfW1);
        from.setDate(mondayOfW1.getDate() + (week - 1) * 7);
        to = new Date(from);
        to.setDate(from.getDate() + 6);
        to.setHours(23, 59, 59, 999);
      } else if (period === "month") {
        const [y, m] = filterMonth.split("-").map(Number);
        from = new Date(y, m - 1, 1, 0, 0, 0, 0);
        to = new Date(y, m, 0, 23, 59, 59, 999);
      } else {
        const y = Number(filterYear);
        from = new Date(y, 0, 1, 0, 0, 0, 0);
        to = new Date(y, 11, 31, 23, 59, 59, 999);
      }
      return {
        dateFrom: from.toISOString(),
        dateTo: to.toISOString(),
      };
    };
    const range = computeDateRange();
    getFinanceSummary(range).then((data) => { if (!cancelled) setFinance(data); }).catch(() => {});
    return () => { cancelled = true; };
  }, [period, filterDate, filterWeek, filterMonth, filterYear]);

  // ─── Collapsible sections ───────────────────────────────────────────────

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const toggleSection = (key: string) => setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));

  const filteredOrders = useMemo(() => {
    if (period === "all") return orders;
    const now = new Date();
    let from: Date;
    let to: Date;
    if (period === "day") {
      const [y, m, d] = filterDate.split("-").map(Number);
      from = new Date(y, m - 1, d, 0, 0, 0, 0);
      to = new Date(y, m - 1, d, 23, 59, 59, 999);
    } else if (period === "week") {
      // filterWeek = "2026-W28" → compute Monday of that week
      const [yearStr, weekStr] = filterWeek.split("-W");
      const year = Number(yearStr);
      const week = Number(weekStr);
      // Jan 4 is always in week 1; find Monday of target week
      const jan4 = new Date(year, 0, 4);
      const dayOfWeek = jan4.getDay();
      const mondayOfW1 = new Date(jan4);
      mondayOfW1.setDate(jan4.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
      from = new Date(mondayOfW1);
      from.setDate(mondayOfW1.getDate() + (week - 1) * 7);
      to = new Date(from);
      to.setDate(from.getDate() + 6);
      to.setHours(23, 59, 59, 999);
    } else if (period === "month") {
      const [y, m] = filterMonth.split("-").map(Number);
      from = new Date(y, m - 1, 1, 0, 0, 0, 0);
      to = new Date(y, m, 0, 23, 59, 59, 999);
    } else {
      const y = Number(filterYear);
      from = new Date(y, 0, 1, 0, 0, 0, 0);
      to = new Date(y, 11, 31, 23, 59, 59, 999);
    }
    return orders.filter((o) => {
      const d = new Date(o.createdAt);
      return d >= from && d <= to;
    });
  }, [orders, period, filterDate, filterWeek, filterMonth, filterYear]);

  // ─── Core stats ──────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const total = filteredOrders.length;
    const completed = filteredOrders.filter((o) => o.status === ORDER_STATUS.COMPLETED);
    const revenue = completed.reduce((sum, o) => sum + parsePrice(o.quotedPrice), 0);
    const conversion = total > 0 ? Math.round((completed.length / total) * 100) : 0;
    const averageCheck = completed.length > 0 ? Math.round(revenue / completed.length) : 0;
    return { total, completedCount: completed.length, revenue, conversion, averageCheck };
  }, [filteredOrders]);

  // ─── Cancelled stats ─────────────────────────────────────────────────────

  const cancelledStats = useMemo(() => {
    const cancelled = filteredOrders.filter((o) => o.status === ORDER_STATUS.CANCELLED);
    const cancelledPercent = filteredOrders.length > 0 ? Math.round((cancelled.length / filteredOrders.length) * 100) : 0;
    const reasonCounts: Record<string, number> = {};
    cancelled.forEach((o) => {
      if (o.cancelReason) reasonCounts[o.cancelReason] = (reasonCounts[o.cancelReason] || 0) + 1;
    });
    const topReasons = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return { count: cancelled.length, percent: cancelledPercent, topReasons };
  }, [filteredOrders]);

  // ─── Rating stats ────────────────────────────────────────────────────────

  const ratingStats = useMemo(() => {
    const ratings = filteredOrders.map((o) => o.reviewRating).filter((r): r is number => r != null && r > 0);
    const avg = ratings.length > 0 ? (ratings.reduce((a, b) => a + b, 0) / ratings.length) : null;
    return { count: ratings.length, avg };
  }, [filteredOrders]);

  // ─── Reviews data ───────────────────────────────────────────────────────

  const parseReview = (comment: string | null | undefined) => {
    if (!comment) return { text: "", likes: [] as string[], dislikes: [] as string[] };
    try {
      const parsed = JSON.parse(comment);
      return {
        text: parsed.text || "",
        likes: Array.isArray(parsed.likes) ? parsed.likes : [],
        dislikes: Array.isArray(parsed.dislikes) ? parsed.dislikes : [],
      };
    } catch {
      return { text: comment, likes: [] as string[], dislikes: [] as string[] };
    }
  };

  const reviews = useMemo(() => {
    return filteredOrders
      .filter((o) => o.reviewRating != null && o.reviewRating > 0)
      .map((o) => ({
        id: o.id,
        displayId: o.displayId || o.id.slice(-6).toUpperCase(),
        customerName: o.customerName,
        serviceTitle: o.serviceTitle,
        rating: o.reviewRating!,
        date: o.createdAt,
        ...parseReview(o.reviewComment),
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [filteredOrders]);

  const [reviewFilter, setReviewFilter] = useState<"all" | "positive" | "neutral" | "negative">("all");

  const filteredReviews = useMemo(() => {
    if (reviewFilter === "positive") return reviews.filter((r) => r.rating >= 4);
    if (reviewFilter === "negative") return reviews.filter((r) => r.rating <= 2);
    if (reviewFilter === "neutral") return reviews.filter((r) => r.rating === 3);
    return reviews;
  }, [reviews, reviewFilter]);

  const ratingDistribution = useMemo(() => {
    const dist = [0, 0, 0, 0, 0];
    reviews.forEach((r) => { dist[r.rating - 1]++; });
    return dist;
  }, [reviews]);

  // ─── Repeat customer stats ───────────────────────────────────────────────

  const repeatStats = useMemo(() => {
    const customerOrdersList: Record<string, string[]> = {};
    filteredOrders.forEach((o) => {
      const key = o.customerPhone || o.customerName;
      if (key) {
        if (!customerOrdersList[key]) customerOrdersList[key] = [];
        customerOrdersList[key].push(o.createdAt);
      }
    });
    const uniqueCustomers = Object.keys(customerOrdersList).length;
    const repeatEntries = Object.values(customerOrdersList).filter((dates) => dates.length > 1);
    const repeatCustomers = repeatEntries.length;
    const rate = uniqueCustomers > 0 ? Math.round((repeatCustomers / uniqueCustomers) * 100) : 0;

    // Average interval between orders for repeat customers (in days)
    let avgIntervalDays = 0;
    if (repeatEntries.length > 0) {
      const totalDays = repeatEntries.reduce((sum, dates) => {
        const sorted = [...dates].sort();
        let intervalSum = 0;
        for (let i = 1; i < sorted.length; i++) {
          intervalSum += (new Date(sorted[i]).getTime() - new Date(sorted[i - 1]).getTime()) / 86400000;
        }
        return sum + intervalSum / (sorted.length - 1);
      }, 0);
      avgIntervalDays = totalDays / repeatEntries.length;
    }
    const avgIntervalMonths = avgIntervalDays > 0 ? avgIntervalDays / 30.44 : 0;

    return { uniqueCustomers, repeatCustomers, rate, avgIntervalMonths };
  }, [filteredOrders]);

  // ─── Cleaning duration stats (by service, worker, property type) ─────────

  const durationItems = useMemo(() => {
    const items: { hours: number; service: string; propertyType: string; workerIds: string[]; workerNames: string[] }[] = [];
    filteredOrders.forEach((o) => {
      const startStr = o.cleaningStartedAt || o.scheduledStart;
      const endStr = o.cleaningFinishedAt || o.scheduledEnd;
      if (startStr && endStr) {
        const start = new Date(startStr).getTime();
        const end = new Date(endStr).getTime();
        const hours = (end - start) / (1000 * 60 * 60);
        if (hours > 0 && hours < 48) {
          items.push({
            hours,
            service: serviceNames[o.serviceSlug] || o.serviceTitle || o.serviceSlug,
            propertyType: o.propertyType || "Не указано",
            workerIds: o.workers?.map((w) => w.id) ?? [],
            workerNames: o.workers?.map((w) => w.name) ?? [],
          });
        }
      }
    });
    return items;
  }, [filteredOrders]);

  const durationStats = useMemo(() => {
    const byService: Record<string, { totalHours: number; count: number }> = {};
    durationItems.forEach((item) => {
      if (!byService[item.service]) byService[item.service] = { totalHours: 0, count: 0 };
      byService[item.service].totalHours += item.hours;
      byService[item.service].count++;
    });
    return Object.entries(byService)
      .map(([name, { totalHours, count }]) => ({
        name,
        hours: Math.round((totalHours / count) * 10) / 10,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredOrders]);

  const durationByWorker = useMemo(() => {
    const byWorker: Record<string, { totalHours: number; count: number }> = {};
    durationItems.forEach((item) => {
      item.workerNames.forEach((name) => {
        if (!byWorker[name]) byWorker[name] = { totalHours: 0, count: 0 };
        byWorker[name].totalHours += item.hours;
        byWorker[name].count++;
      });
    });
    return Object.entries(byWorker)
      .map(([name, { totalHours, count }]) => ({
        name,
        hours: Math.round((totalHours / count) * 10) / 10,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredOrders]);

  // Worker × Service breakdown
  const durationByWorkerService = useMemo(() => {
    const workerSet = new Set<string>();
    const serviceSet = new Set<string>();
    const map: Record<string, Record<string, { total: number; count: number }>> = {};
    durationItems.forEach((item) => {
      item.workerNames.forEach((wName) => {
        workerSet.add(wName);
        serviceSet.add(item.service);
        if (!map[wName]) map[wName] = {};
        if (!map[wName][item.service]) map[wName][item.service] = { total: 0, count: 0 };
        map[wName][item.service].total += item.hours;
        map[wName][item.service].count++;
      });
    });
    const workers = [...workerSet].sort((a, b) => {
      const countA = Object.values(map[a] ?? {}).reduce((s, v) => s + v.count, 0);
      const countB = Object.values(map[b] ?? {}).reduce((s, v) => s + v.count, 0);
      return countB - countA;
    });
    const services = [...serviceSet].sort();
    return { workers, services, map };
  }, [filteredOrders]);

  // Worker × Property Type breakdown
  const durationByWorkerPt = useMemo(() => {
    const workerSet = new Set<string>();
    const ptSet = new Set<string>();
    const map: Record<string, Record<string, { total: number; count: number }>> = {};
    durationItems.forEach((item) => {
      item.workerNames.forEach((wName) => {
        workerSet.add(wName);
        ptSet.add(item.propertyType);
        if (!map[wName]) map[wName] = {};
        if (!map[wName][item.propertyType]) map[wName][item.propertyType] = { total: 0, count: 0 };
        map[wName][item.propertyType].total += item.hours;
        map[wName][item.propertyType].count++;
      });
    });
    const workers = [...workerSet].sort((a, b) => {
      const countA = Object.values(map[a] ?? {}).reduce((s, v) => s + v.count, 0);
      const countB = Object.values(map[b] ?? {}).reduce((s, v) => s + v.count, 0);
      return countB - countA;
    });
    const pts = [...ptSet].sort();
    return { workers, pts, map };
  }, [filteredOrders]);

  const durationByPropertyType = useMemo(() => {
    const byPt: Record<string, { totalHours: number; count: number }> = {};
    durationItems.forEach((item) => {
      if (!byPt[item.propertyType]) byPt[item.propertyType] = { totalHours: 0, count: 0 };
      byPt[item.propertyType].totalHours += item.hours;
      byPt[item.propertyType].count++;
    });
    return Object.entries(byPt)
      .map(([name, { totalHours, count }]) => ({
        name,
        hours: Math.round((totalHours / count) * 10) / 10,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredOrders]);

  // ─── Property type stats ─────────────────────────────────────────────────

  const propertyTypeStats = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredOrders.forEach((o) => {
      const pt = o.propertyType || "Не указано";
      counts[pt] = (counts[pt] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [filteredOrders]);

  // ─── Top workers stats ───────────────────────────────────────────────────

  const topWorkersStats = useMemo(() => {
    const workerCounts: Record<string, { name: string; count: number }> = {};
    filteredOrders.forEach((o) => {
      if (o.status === ORDER_STATUS.COMPLETED && o.workers) {
        o.workers.forEach((w) => {
          if (!workerCounts[w.id]) workerCounts[w.id] = { name: w.name, count: 0 };
          workerCounts[w.id].count++;
        });
      }
    });
    return Object.values(workerCounts).sort((a, b) => b.count - a.count).slice(0, 5);
  }, [filteredOrders]);

  // ─── Source breakdown ────────────────────────────────────────────────────

  const sourceBreakdown = useMemo(() => {
    const sources: Record<string, { count: number; revenue: number }> = {};
    SOURCE_KEYS.forEach((k) => { sources[k] = { count: 0, revenue: 0 }; });
    filteredOrders.forEach((o) => {
      const key = (o.source || "").toUpperCase() || "UNKNOWN";
      if (!sources[key]) sources[key] = { count: 0, revenue: 0 };
      sources[key].count++;
      if (o.status === ORDER_STATUS.COMPLETED) sources[key].revenue += parsePrice(o.quotedPrice);
    });
    return sources;
  }, [filteredOrders]);

  // ─── Chart data (period-aware granularity) ─────────────────────────────

  const chartData = useMemo(() => {
    const revMap: Record<string, number> = {};
    const cntMap: Record<string, number> = {};

    const pad = (n: number) => String(n).padStart(2, "0");
    const monthNames = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"];
    const dayNames = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

    // Only count completed orders
    const completed = filteredOrders.filter((o) => o.status === ORDER_STATUS.COMPLETED);

    if (period === "day") {
      // Aggregate by hour within the selected day
      const [y, m, d] = filterDate.split("-").map(Number);
      for (let h = 0; h < 24; h++) {
        const key = `${pad(h)}:00`;
        revMap[key] = 0;
        cntMap[key] = 0;
      }
      completed.forEach((o) => {
        const dt = new Date(o.createdAt);
        const key = `${pad(dt.getHours())}:00`;
        cntMap[key] = (cntMap[key] || 0) + 1;
        revMap[key] = (revMap[key] || 0) + parsePrice(o.quotedPrice);
      });
    } else if (period === "week") {
      // Aggregate by day within the selected week
      const [ys, ws] = filterWeek.split("-W");
      const year = Number(ys), week = Number(ws);
      const jan4 = new Date(year, 0, 4);
      const d4 = jan4.getDay();
      const mondayOfW1 = new Date(jan4);
      mondayOfW1.setDate(jan4.getDate() - (d4 === 0 ? 6 : d4 - 1));
      const monday = new Date(mondayOfW1);
      monday.setDate(mondayOfW1.getDate() + (week - 1) * 7);
      for (let i = 0; i < 7; i++) {
        const dt = new Date(monday);
        dt.setDate(monday.getDate() + i);
        const key = `${dayNames[dt.getDay()]} ${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}`;
        revMap[key] = 0;
        cntMap[key] = 0;
      }
      completed.forEach((o) => {
        const dt = new Date(o.createdAt);
        const key = `${dayNames[dt.getDay()]} ${pad(dt.getDate())}.${pad(dt.getMonth() + 1)}`;
        cntMap[key] = (cntMap[key] || 0) + 1;
        revMap[key] = (revMap[key] || 0) + parsePrice(o.quotedPrice);
      });
    } else if (period === "month") {
      // Aggregate by week within the selected month
      const [y, m] = filterMonth.split("-").map(Number);
      const firstDay = new Date(y, m - 1, 1);
      const daysInMonth = new Date(y, m, 0).getDate();
      // Determine which week each day belongs to (week starts on Monday)
      const weekOf = (day: number) => {
        const dow = new Date(y, m - 1, day).getDay(); // 0=Sun
        const iso = dow === 0 ? 6 : dow - 1; // 0=Mon
        return Math.floor((day + iso - 1) / 7) + 1;
      };
      const totalWeeks = weekOf(daysInMonth);
      for (let w = 1; w <= totalWeeks; w++) {
        const key = `Неделя ${w}`;
        revMap[key] = 0;
        cntMap[key] = 0;
      }
      completed.forEach((o) => {
        const dt = new Date(o.createdAt);
        const key = `Неделя ${weekOf(dt.getDate())}`;
        cntMap[key] = (cntMap[key] || 0) + 1;
        revMap[key] = (revMap[key] || 0) + parsePrice(o.quotedPrice);
      });
    } else if (period === "year") {
      // Aggregate by month within the selected year
      const y = Number(filterYear);
      for (let m = 0; m < 12; m++) {
        const key = monthNames[m];
        revMap[key] = 0;
        cntMap[key] = 0;
      }
      completed.forEach((o) => {
        const dt = new Date(o.createdAt);
        const key = monthNames[dt.getMonth()];
        cntMap[key] = (cntMap[key] || 0) + 1;
        revMap[key] = (revMap[key] || 0) + parsePrice(o.quotedPrice);
      });
    } else {
      // "all" — aggregate by month+year
      completed.forEach((o) => {
        const dt = new Date(o.createdAt);
        const key = dt.toLocaleDateString("ru-RU", { month: "short", year: "numeric" });
        cntMap[key] = (cntMap[key] || 0) + 1;
        revMap[key] = (revMap[key] || 0) + parsePrice(o.quotedPrice);
      });
    }
    return { revMap, cntMap };
  }, [filteredOrders, period, filterDate, filterWeek, filterMonth, filterYear]);

  // ─── Services pie ────────────────────────────────────────────────────────

  const servicesPie = useMemo(() => {
    const map: Record<string, number> = {};
    filteredOrders.forEach((o) => {
      const name = serviceNames[o.serviceSlug] || o.serviceTitle || o.serviceSlug;
      map[name] = (map[name] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredOrders]);

  // ─── Sources pie ─────────────────────────────────────────────────────────

  const sourcesPie = useMemo(() => {
    return Object.entries(sourceBreakdown)
      .filter(([, v]) => v.count > 0)
      .map(([key, v]) => ({ name: extendedSourceLabels[key] || key, value: v.count }));
  }, [sourceBreakdown]);

  // ─── Load by day of week (all time) ──────────────────────────────────────

  const dayOfWeekStats = useMemo(() => {
    const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    orders.forEach((o) => {
      const d = new Date(o.createdAt).getDay();
      const idx = d === 0 ? 6 : d - 1;
      counts[idx]++;
    });
    return days.map((name, i) => ({ name, count: counts[i] }));
  }, [orders]);

  // ─── Load by hour of day (all time) ─────────────────────────────────────

  const hourStats = useMemo(() => {
    const counts: Record<number, number> = {};
    orders.forEach((o) => {
      const h = new Date(o.createdAt).getHours();
      counts[h] = (counts[h] || 0) + 1;
    });
    return Array.from({ length: 15 }, (_, i) => {
      const h = i + 7;
      return { name: `${String(h).padStart(2, "0")}:00`, count: counts[h] || 0 };
    });
  }, [orders]);

  // ─── Average cleaning duration (overall) ─────────────────────────────────

  const avgCleaningDuration = useMemo(() => {
    if (durationItems.length === 0) return null;
    const totalHours = durationItems.reduce((sum, item) => sum + item.hours, 0);
    return Math.round((totalHours / durationItems.length) * 10) / 10;
  }, [durationItems]);

  // ─── Derived values ─────────────────────────────────────────────────────

  const hasData = filteredOrders.length > 0;
  const chartKeys = Object.keys(chartData.cntMap).sort((a, b) => {
    const parseRu = (s: string) => {
      const [mon, year] = s.replace(".", "").split(" ");
      const months: Record<string, number> = { "янв": 0, "фев": 1, "мар": 2, "апр": 3, "май": 4, "мая": 4, "июн": 5, "июл": 6, "авг": 7, "сен": 8, "окт": 9, "ноя": 10, "дек": 11 };
      return new Date(Number(year), months[mon] ?? 0).getTime();
    };
    // For "day" period, sort by hour
    if (period === "day") return a.localeCompare(b);
    // For "month" period, sort by week number
    if (period === "month") {
      const wn = (s: string) => parseInt(s.replace("Неделя ", ""), 10);
      return wn(a) - wn(b);
    }
    // For "year" period, sort by month name order
    if (period === "year") {
      const monthOrder = ["Янв", "Фев", "Мар", "Апр", "Май", "Июн", "Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"];
      return monthOrder.indexOf(a) - monthOrder.indexOf(b);
    }
    // For "week" and "all", parse Russian date strings
    return parseRu(a) - parseRu(b);
  });

  // ─── Chart options ───────────────────────────────────────────────────────

  const revenueChartOption = useMemo(() => ({
    tooltip: { trigger: "axis" as const },
    xAxis: { type: "category" as const, data: chartKeys },
    yAxis: { type: "value" as const, axisLabel: { formatter: "{value} ₽" } },
    series: [
      {
        data: chartKeys.map((k) => chartData.revMap[k] || 0),
        type: "bar" as const,
        itemStyle: { color: ACCENT_COLOR, borderRadius: [4, 4, 0, 0] },
      },
    ],
    grid: { left: "3%", right: "4%", bottom: "3%", containLabel: true },
  }), [chartKeys, chartData]);

  const ordersChartOption = useMemo(() => ({
    tooltip: { trigger: "axis" as const },
    xAxis: { type: "category" as const, data: chartKeys },
    yAxis: { type: "value" as const },
    series: [
      {
        data: chartKeys.map((k) => chartData.cntMap[k] || 0),
        type: "line" as const,
        smooth: true,
        areaStyle: { opacity: 0.1 },
        itemStyle: { color: ACCENT_COLOR },
      },
    ],
    grid: { left: "3%", right: "4%", bottom: "3%", containLabel: true },
  }), [chartKeys, chartData]);

  const sourcesChartOption = useMemo(() => ({
    tooltip: { trigger: "item" as const },
    series: [
      {
        type: "pie" as const,
        radius: ["40%", "70%"],
        data: sourcesPie,
        itemStyle: { borderRadius: 4 },
        color: CHART_PALETTE.slice(0, 4),
        label: { formatter: "{b}\n{c} шт" },
      },
    ],
  }), [sourcesPie]);

  const servicesChartOption = useMemo(() => ({
    tooltip: { trigger: "item" as const },
    series: [
      {
        type: "pie" as const,
        radius: ["40%", "70%"],
        data: servicesPie,
        itemStyle: { borderRadius: 4 },
        color: CHART_PALETTE,
      },
    ],
  }), [servicesPie]);

  const dayOfWeekChartOption = useMemo(() => ({
    tooltip: { trigger: "axis" as const },
    xAxis: { type: "value" as const, axisLabel: { formatter: "{value}" } },
    yAxis: {
      type: "category" as const,
      data: dayOfWeekStats.map((d) => d.name).reverse(),
    },
    series: [
      {
        data: dayOfWeekStats.map((d) => d.count).reverse(),
        type: "bar" as const,
        itemStyle: { color: ACCENT_COLOR, borderRadius: [0, 4, 4, 0] },
      },
    ],
    grid: { left: "3%", right: "6%", bottom: "3%", containLabel: true },
  }), [dayOfWeekStats]);

  const hourChartOption = useMemo(() => ({
    tooltip: { trigger: "axis" as const },
    xAxis: { type: "category" as const, data: hourStats.map((h) => h.name) },
    yAxis: { type: "value" as const },
    series: [
      {
        data: hourStats.map((h) => h.count),
        type: "bar" as const,
        itemStyle: { color: ACCENT_COLOR, borderRadius: [4, 4, 0, 0] },
      },
    ],
    grid: { left: "3%", right: "4%", bottom: "3%", containLabel: true },
  }), [hourStats]);

  const durationChartOption = useMemo(() => ({
    tooltip: { trigger: "axis" as const },
    xAxis: { type: "value" as const, axisLabel: { formatter: "{value} ч" } },
    yAxis: {
      type: "category" as const,
      data: durationStats.map((d) => d.name).reverse(),
    },
    series: [
      {
        data: durationStats.map((d) => d.hours).reverse(),
        type: "bar" as const,
        itemStyle: { color: ACCENT_COLOR, borderRadius: [0, 4, 4, 0] },
      },
    ],
    grid: { left: "3%", right: "8%", bottom: "3%", containLabel: true },
  }), [durationStats]);

  const durationByWorkerServiceChartOption = useMemo(() => {
    const { workers, services, map } = durationByWorkerService;
    return {
      tooltip: { trigger: "axis" as const },
      legend: { data: services, bottom: 0, textStyle: { fontSize: 10 }, type: "scroll" },
      xAxis: { type: "value" as const, axisLabel: { formatter: "{value} ч" } },
      yAxis: { type: "category" as const, data: workers.slice().reverse(), axisLabel: { width: 80, overflow: "truncate" } },
      series: services.map((svc, i) => ({
        name: svc,
        type: "bar" as const,
        data: workers.map((w) => {
          const entry = map[w]?.[svc];
          return entry ? Math.round((entry.total / entry.count) * 10) / 10 : 0;
        }).reverse(),
        itemStyle: { color: SERVICE_COLORS[i % SERVICE_COLORS.length], borderRadius: [0, 4, 4, 0] },
        barMaxWidth: 20,
      })),
      grid: { left: "3%", right: "6%", bottom: "15%", top: "3%", containLabel: true },
    };
  }, [durationByWorkerService]);

  const durationByWorkerPtChartOption = useMemo(() => {
    const { workers, pts, map } = durationByWorkerPt;
    return {
      tooltip: { trigger: "axis" as const },
      legend: { data: pts, bottom: 0, textStyle: { fontSize: 10 }, type: "scroll" },
      xAxis: { type: "value" as const, axisLabel: { formatter: "{value} ч" } },
      yAxis: { type: "category" as const, data: workers.slice().reverse(), axisLabel: { width: 80, overflow: "truncate" } },
      series: pts.map((pt, i) => ({
        name: pt,
        type: "bar" as const,
        data: workers.map((w) => {
          const entry = map[w]?.[pt];
          return entry ? Math.round((entry.total / entry.count) * 10) / 10 : 0;
        }).reverse(),
        itemStyle: { color: PT_COLORS[i % PT_COLORS.length], borderRadius: [0, 4, 4, 0] },
        barMaxWidth: 20,
      })),
      grid: { left: "3%", right: "6%", bottom: "15%", top: "3%", containLabel: true },
    };
  }, [durationByWorkerPt]);

  const durationByPtChartOption = useMemo(() => ({
    tooltip: { trigger: "axis" as const },
    xAxis: { type: "value" as const, axisLabel: { formatter: "{value} ч" } },
    yAxis: {
      type: "category" as const,
      data: durationByPropertyType.map((d) => d.name).reverse(),
    },
    series: [
      {
        data: durationByPropertyType.map((d) => d.hours).reverse(),
        type: "bar" as const,
        itemStyle: { color: CHART_YELLOW, borderRadius: [0, 4, 4, 0] },
      },
    ],
    grid: { left: "3%", right: "8%", bottom: "3%", containLabel: true },
  }), [durationByPropertyType]);

  const propertyTypeChartOption = useMemo(() => ({
    tooltip: { trigger: "item" as const },
    series: [
      {
        type: "pie" as const,
        radius: ["40%", "70%"],
        data: propertyTypeStats,
        itemStyle: { borderRadius: 4 },
        color: CHART_PALETTE,
        label: { formatter: "{b}\n{c} шт" },
      },
    ],
  }), [propertyTypeStats]);

  // ─── Stat cards ──────────────────────────────────────────────────────────

  const statCards = useMemo(() => [
    { icon: <ShoppingCart className="h-5 w-5" />, label: "Всего заявок", value: stats.total },
    { icon: <TrendingUp className="h-5 w-5" />, label: "Выполнено", value: stats.completedCount },
    {
      icon: <Ban className="h-5 w-5" />,
      label: "Отменено",
      value: hasData ? `${cancelledStats.count} (${cancelledStats.percent}%)` : "0",
    },
    { icon: <Users className="h-5 w-5" />, label: "Конверсия", value: hasData ? `${stats.conversion}%` : "0%" },
    {
      icon: <Users className="h-5 w-5" />,
      label: "Повторные клиенты",
      value: repeatStats.uniqueCustomers > 0
        ? `${repeatStats.rate}% (${repeatStats.repeatCustomers}/${repeatStats.uniqueCustomers})`
        : "Недостаточно данных",
      subtitle: repeatStats.repeatCustomers > 0 && repeatStats.avgIntervalMonths > 0
        ? `заказывают раз в ${repeatStats.avgIntervalMonths < 1 ? Math.round(repeatStats.avgIntervalMonths * 30) + " дн." : repeatStats.avgIntervalMonths % 1 === 0 ? repeatStats.avgIntervalMonths + " мес." : repeatStats.avgIntervalMonths.toFixed(1).replace(".", ",") + " мес."}`
        : undefined,
    },
    {
      icon: <Star className="h-5 w-5" />,
      label: "Средняя оценка",
      value: ratingStats.count < 1 ? "Недостаточно данных" : `${ratingStats.avg?.toFixed(1)} ★ (${ratingStats.count})`,
    },
    { icon: <DollarSign className="h-5 w-5" />, label: "Выручка", value: formatPrice(stats.revenue) },
    { icon: <Wallet className="h-5 w-5" />, label: "Средний чек", value: stats.averageCheck > 0 ? formatPrice(stats.averageCheck) : "—" },
    ...(finance ? [{
      icon: <TrendingUp className="h-5 w-5" />,
      label: "Прибыль",
      value: formatPrice(finance.profit, false),
    }] : []),
    ...(finance ? [{
      icon: <Wallet className="h-5 w-5" />,
      label: "Расходы",
      value: finance.expenses.total > 0 ? formatPrice(finance.expenses.total, false) : "0 ₽",
    }] : []),
    {
      icon: <RefreshCw className="h-5 w-5" />,
      label: "Среднее время уборки",
      value: avgCleaningDuration != null ? `${avgCleaningDuration} ч` : "Недостаточно данных",
    },
  ], [stats, cancelledStats, hasData, repeatStats, ratingStats, finance, avgCleaningDuration]);

  const PERIOD_LABELS: Record<FilterPeriod, string> = {
    day: "День", week: "Неделя", month: "Месяц", year: "Год", all: "Всё время",
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Статистика</h2>
        <button onClick={() => { setLoading(true); loadOrders(); }} disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Обновить
        </button>
      </div>

      {/* Global period filter */}
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-medium text-gray-500">Период:</span>
          <div className="flex items-center gap-1">
            {(["day", "week", "month", "year", "all"] as FilterPeriod[]).map((p) => (
              <button key={p} onClick={() => setPeriod(p)}
                className={`rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  period === p
                    ? "bg-accent text-white shadow-sm"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                }`}>
                {PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
          {period === "day" && (
            <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 outline-none focus:border-accent focus:ring-1 focus:ring-accent" />
          )}
          {period === "week" && (
            <div className="relative">
              <button type="button" onClick={() => (document.getElementById("week-picker-global") as HTMLInputElement)?.showPicker?.()}
                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:border-accent transition-colors cursor-pointer">
                {(() => {
                  const [ys, ws] = filterWeek.split("-W");
                  const y = Number(ys), w = Number(ws);
                  const j4 = new Date(y, 0, 4);
                  const d4 = j4.getDay();
                  const m1 = new Date(j4); m1.setDate(j4.getDate() - (d4 === 0 ? 6 : d4 - 1));
                  const mon = new Date(m1); mon.setDate(m1.getDate() + (w - 1) * 7);
                  const mn = ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
                  const fd = new Date(mon.getFullYear(), mon.getMonth(), 1);
                  const foff = fd.getDay() === 0 ? 6 : fd.getDay() - 1;
                  const fm = new Date(fd); fm.setDate(fd.getDate() + (foff === 0 ? 0 : 7 - foff));
                  const wom = Math.floor((mon.getDate() - fm.getDate()) / 7) + 1;
                  return `${mn[mon.getMonth()]} ${mon.getFullYear()}, нел.${wom}`;
                })()}
              </button>
              <input id="week-picker-global" type="week" value={filterWeek}
                onChange={(e) => setFilterWeek(e.target.value)}
                className="absolute inset-0 h-0 w-0 opacity-0 pointer-events-none" />
            </div>
          )}
          {period === "month" && (
            <input type="month" value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 outline-none focus:border-accent focus:ring-1 focus:ring-accent" />
          )}
          {period === "year" && (
            <input type="number" value={filterYear} min="2020" max="2099"
              onChange={(e) => setFilterYear(e.target.value)}
              className="w-20 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs text-gray-700 outline-none focus:border-accent focus:ring-1 focus:ring-accent" />
          )}
        </div>
      </div>

      {/* Stat cards — 2 rows of 4 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s, i) => (
          <div key={i} className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent">
              {s.icon}
            </div>
            <p className="text-xs uppercase tracking-wide text-gray-400">{s.label}</p>
            <div className="mt-1 flex items-baseline gap-2">
              <p className="text-xl font-semibold text-gray-900">{s.value}</p>
              {"subtitle" in s && s.subtitle && (
                <p className="text-xs text-gray-400">{s.subtitle}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ─── Section: Отзывы клиентов ─────────────────────────────────────── */}
      {reviews.length > 0 && (
        <section>
          <button onClick={() => toggleSection("reviews")}
            className="flex w-full items-center gap-2 rounded-2xl bg-white px-5 py-4 text-left shadow-sm transition-colors hover:bg-gray-50">
            <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${collapsed["reviews"] ? "-rotate-90" : ""}`} />
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Отзывы клиентов</h3>
            <span className="ml-auto rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">{reviews.length}</span>
          </button>
          {!collapsed["reviews"] && (
            <div className="mt-2 rounded-2xl bg-white p-5 shadow-sm">
              {/* Rating distribution */}
              <div className="mb-5 flex items-center gap-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-gray-900">{ratingStats.avg?.toFixed(1) ?? "—"}</p>
                  <p className="text-xs text-gray-400">из 5 ({ratingStats.count} оценок)</p>
                </div>
                <div className="flex-1 space-y-1">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = ratingDistribution[star - 1];
                    const pct = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                    return (
                      <div key={star} className="flex items-center gap-2">
                        <span className="w-3 text-[11px] text-gray-400">{star}</span>
                        <div className="h-2 flex-1 rounded-full bg-gray-100">
                          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-6 text-right text-[11px] text-gray-400">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Filter tabs */}
              <div className="mb-4 flex flex-wrap gap-1.5">
                {([
                  { key: "all", label: "Все" },
                  { key: "positive", label: "4-5 ★" },
                  { key: "neutral", label: "3 ★" },
                  { key: "negative", label: "1-2 ★" },
                ] as const).map((f) => (
                  <button key={f.key} onClick={() => setReviewFilter(f.key)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      reviewFilter === f.key
                        ? "bg-accent text-white"
                        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                    }`}>
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Reviews list */}
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {filteredReviews.length === 0 ? (
                  <p className="py-8 text-center text-sm text-gray-400">Нет отзывов по фильтру</p>
                ) : filteredReviews.map((r) => (
                  <div key={r.id} className="rounded-xl border border-gray-100 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <div>
                        <span className="text-sm font-medium text-gray-900">{r.customerName}</span>
                        <span className="ml-2 text-xs text-gray-400">{r.serviceTitle}</span>
                        <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500">#{r.displayId}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-amber-400">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                        <span className="text-[10px] text-gray-400">{formatDate(r.date)}</span>
                      </div>
                    </div>
                    {r.text && <p className="mb-2 text-sm text-gray-600">{r.text}</p>}
                    {(r.likes.length > 0 || r.dislikes.length > 0) && (
                      <div className="flex flex-wrap gap-1.5">
                        {r.likes.map((tag: string, i: number) => (
                          <span key={`l${i}`} className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-medium text-green-700">+ {tag}</span>
                        ))}
                        {r.dislikes.map((tag: string, i: number) => (
                          <span key={`d${i}`} className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-600">- {tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ─── Section: Выручка и заказы ───────────────────────────────────── */}
      <section>
        <button onClick={() => toggleSection("revenue")}
          className="flex w-full items-center gap-2 rounded-2xl bg-white px-5 py-4 text-left shadow-sm transition-colors hover:bg-gray-50">
          <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${collapsed["revenue"] ? "-rotate-90" : ""}`} />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Выручка и заказы</h3>
        </button>
        {!collapsed["revenue"] && (
          <div className="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">Выручка</h4>
              {hasData ? (
                <ReactECharts option={revenueChartOption} style={{ height: 300 }} />
              ) : (
                <div className="flex h-[300px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
              )}
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">Заказы</h4>
              {hasData ? (
                <ReactECharts option={ordersChartOption} style={{ height: 300 }} />
              ) : (
                <div className="flex h-[300px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ─── Section: Услуги и источники ─────────────────────────────────── */}
      <section>
        <button onClick={() => toggleSection("services")}
          className="flex w-full items-center gap-2 rounded-2xl bg-white px-5 py-4 text-left shadow-sm transition-colors hover:bg-gray-50">
          <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${collapsed["services"] ? "-rotate-90" : ""}`} />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Услуги и источники</h3>
        </button>
        {!collapsed["services"] && (
          <div className="mt-3 flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">Популярность услуг</h4>
                {servicesPie.length > 0 ? (
                  <ReactECharts option={servicesChartOption} style={{ height: 300 }} />
                ) : (
                  <div className="flex h-[300px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
                )}
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">Источники</h4>
                {sourcesPie.length > 0 ? (
                  <ReactECharts option={sourcesChartOption} style={{ height: 300 }} />
                ) : (
                  <div className="flex h-[300px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
                )}
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">Тип объекта</h4>
                {propertyTypeStats.length > 0 ? (
                  <ReactECharts option={propertyTypeChartOption} style={{ height: 300 }} />
                ) : (
                  <div className="flex h-[300px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
                )}
              </div>
            </div>
            {/* Source cards */}
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">Детализация по источникам</h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {SOURCE_KEYS.filter((src) => sourceBreakdown[src].count > 0).map((src) => {
                  const data = sourceBreakdown[src];
                  return (
                    <div key={src} className="flex items-start gap-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${sourceColors[src] || sourceColors.UNKNOWN}`}>
                        {sourceIcons[src] || sourceIcons.UNKNOWN}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{extendedSourceLabels[src] || src}</p>
                        <p className="text-xs text-gray-400">
                          {data.count} заявок · {formatPrice(data.revenue)}
                        </p>
                      </div>
                    </div>
                  );
                })}
                {SOURCE_KEYS.every((src) => sourceBreakdown[src].count === 0) && (
                  <p className="text-sm text-gray-400">Недостаточно данных</p>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ─── Section: Загрузка ───────────────────────────────────────────── */}
      <section>
        <button onClick={() => toggleSection("load")}
          className="flex w-full items-center gap-2 rounded-2xl bg-white px-5 py-4 text-left shadow-sm transition-colors hover:bg-gray-50">
          <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${collapsed["load"] ? "-rotate-90" : ""}`} />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Загрузка</h3>
        </button>
        {!collapsed["load"] && (
          <div className="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">По дням недели</h4>
              {orders.length > 0 ? (
                <ReactECharts option={dayOfWeekChartOption} style={{ height: 250 }} />
              ) : (
                <div className="flex h-[250px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
              )}
            </div>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">По времени суток</h4>
              {orders.length > 0 ? (
                <ReactECharts option={hourChartOption} style={{ height: 250 }} />
              ) : (
                <div className="flex h-[250px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* ─── Section: Время уборки ───────────────────────────────────────── */}
      <section>
        <button onClick={() => toggleSection("duration")}
          className="flex w-full items-center gap-2 rounded-2xl bg-white px-5 py-4 text-left shadow-sm transition-colors hover:bg-gray-50">
          <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${collapsed["duration"] ? "-rotate-90" : ""}`} />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Время уборки</h3>
        </button>
        {!collapsed["duration"] && (
          <div className="mt-3 flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">По услугам</h4>
                {durationStats.length > 0 ? (
                  <ReactECharts option={durationChartOption} style={{ height: 250 }} />
                ) : (
                  <div className="flex h-[250px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
                )}
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">Тип объекта</h4>
                {durationByPropertyType.length > 0 ? (
                  <ReactECharts option={durationByPtChartOption} style={{ height: 250 }} />
                ) : (
                  <div className="flex h-[250px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">Сотрудники × Услуга</h4>
                {durationByWorkerService.workers.length > 0 ? (
                  <ReactECharts option={durationByWorkerServiceChartOption} style={{ height: 250 }} />
                ) : (
                  <div className="flex h-[250px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
                )}
              </div>
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-gray-500">Сотрудники × Тип объекта</h4>
                {durationByWorkerPt.workers.length > 0 ? (
                  <ReactECharts option={durationByWorkerPtChartOption} style={{ height: 250 }} />
                ) : (
                  <div className="flex h-[250px] items-center justify-center text-sm text-gray-400">Недостаточно данных</div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ─── Section: Итоги ─────────────────────────────────────────────── */}
      <section>
        <button onClick={() => toggleSection("summary")}
          className="flex w-full items-center gap-2 rounded-2xl bg-white px-5 py-4 text-left shadow-sm transition-colors hover:bg-gray-50">
          <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${collapsed["summary"] ? "-rotate-90" : ""}`} />
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Итоги</h3>
        </button>
        {!collapsed["summary"] && (
          <div className="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Причины отмен</h4>
              {cancelledStats.topReasons.length > 0 ? (
                <ul className="space-y-2">
                  {cancelledStats.topReasons.map(([reason, count], i) => (
                    <li key={i} className="flex justify-between text-sm">
                      <span className="text-gray-700">{reason}</span>
                      <span className="font-medium text-gray-900">{count}×</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-400">Недостаточно данных</p>
              )}
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm">
              <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Топ исполнителей</h4>
              {topWorkersStats.length > 0 ? (
                <ul className="space-y-2">
                  {topWorkersStats.map((w, i) => (
                    <li key={i} className="flex justify-between text-sm">
                      <span className="text-gray-700">{w.name}</span>
                      <span className="font-medium text-gray-900">{w.count} заказов</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-gray-400">Недостаточно данных</p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Finance Section */}
      {finance && (
        <section className="space-y-3">
          <button
            onClick={() => toggleSection("finance")}
            className="flex w-full items-center gap-2 rounded-2xl bg-white px-5 py-4 text-left shadow-sm transition-colors hover:bg-gray-50"
          >
            <ChevronDown className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${collapsed["finance"] ? "-rotate-90" : ""}`} />
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-700">Финансы</h3>
          </button>
          {!collapsed["finance"] && (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Income vs Expenses Chart */}
              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Доходы vs Расходы</h4>
                <ReactECharts
                  option={{
                    tooltip: { trigger: "axis" },
                    legend: { data: ["Доходы", "Расходы"], bottom: 0 },
                    grid: { top: 10, right: 20, bottom: 40, left: 60 },
                    xAxis: {
                      type: "category",
                      data: Object.keys(finance.charts.monthlyIncome),
                    },
                    yAxis: { type: "value" },
                    series: [
                      {
                        name: "Доходы",
                        type: "bar",
                        data: Object.values(finance.charts.monthlyIncome),
                        itemStyle: { color: CHART_GREEN, borderRadius: [4, 4, 0, 0] },
                      },
                      {
                        name: "Расходы",
                        type: "bar",
                        data: Object.values(finance.charts.monthlyExpenses),
                        itemStyle: { color: CHART_RED, borderRadius: [4, 4, 0, 0] },
                      },
                    ],
                  }}
                  style={{ height: 300 }}
                />
              </div>

              {/* Expenses by Category */}
              <div className="rounded-2xl bg-white p-5 shadow-sm">
                <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Расходы по категориям</h4>
                {finance.expenses.byCategory.length > 0 ? (
                  <ReactECharts
                    option={{
                      tooltip: { trigger: "item", formatter: "{b}: {c} ₽ ({d}%)" },
                      series: [
                        {
                          type: "pie",
                          radius: ["40%", "70%"],
                          avoidLabelOverlap: false,
                          itemStyle: { borderRadius: 8, borderColor: CHART_BORDER, borderWidth: 2 },
                          label: { show: true, formatter: "{b}\n{d}%" },
                          data: finance.expenses.byCategory.map((c) => ({
                            name: c.category === "WORKER_WAGE" ? "Оплата труда"
                              : c.category === "MATERIALS" ? "Материалы"
                              : c.category === "TRANSPORT" ? "Транспорт"
                              : c.category === "RENT" ? "Аренда"
                              : c.category === "PROMO_COMMISSION" ? "Комиссия промокода"
                              : "Прочее",
                            value: Number(c.total),
                            itemStyle: {
                              color: EXPENSE_COLORS[c.category as keyof typeof EXPENSE_COLORS] || EXPENSE_COLORS.OTHER,
                            },
                          })),
                        },
                      ],
                    }}
                    style={{ height: 300 }}
                  />
                ) : (
                  <p className="py-10 text-center text-sm text-gray-400">Нет данных о расходах</p>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
