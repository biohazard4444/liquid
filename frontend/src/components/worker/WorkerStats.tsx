"use client";

import { useState, useEffect } from "react";
import { Check, Wallet, Calendar, Star } from "lucide-react";
import { getWorkerStats } from "@/lib/api/services";
import { clearAuthSession } from "@/lib/admin/auth";
import { formatPrice } from "@/lib/utils";

type ViewMode = "all" | "day" | "month";

interface Stats {
  completedOrders: number;
  totalRevenue: string;
  personalEarnings: string;
  avgRating: string | null;
  ratedOrders: number;
}

export function WorkerStats() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ViewMode>("all");
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      let params: { from?: string; to?: string } | undefined;
      if (mode === "day") {
        params = { from: selectedDate, to: selectedDate };
      } else if (mode === "month") {
        const [y, m] = selectedMonth.split("-").map(Number);
        const from = `${selectedMonth}-01`;
        const lastDay = new Date(y, m, 0).getDate();
        const to = `${selectedMonth}-${String(lastDay).padStart(2, "0")}`;
        params = { from, to };
      }
      const data = await getWorkerStats(params);
      setStats(data);
    } catch (err: any) {
      console.error("Failed to load stats:", err);
      if (err?.status === 401) {
        clearAuthSession();
        window.location.reload();
        return;
      }
      setError("Не удалось загрузить статистику");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadStats(); }, [mode, selectedDate, selectedMonth]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Статистика</h2>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex gap-1 rounded-lg border border-gray-200 bg-white p-1">
            {([
              { id: "all" as ViewMode, label: "Все время" },
              { id: "day" as ViewMode, label: "День" },
              { id: "month" as ViewMode, label: "Месяц" },
            ]).map((t) => (
              <button
                key={t.id}
                onClick={() => setMode(t.id)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  mode === t.id ? "bg-gray-100 text-gray-900" : "text-gray-400 hover:text-gray-600"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {mode === "day" && (
            <div className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1">
              <Calendar className="h-3.5 w-3.5 text-gray-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-xs text-gray-700 outline-none"
              />
            </div>
          )}

          {mode === "month" && (
            <div className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1">
              <Calendar className="h-3.5 w-3.5 text-gray-400" />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="text-xs text-gray-700 outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-accent" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white py-12 shadow-sm">
          <p className="text-sm text-gray-500">{error}</p>
          <button onClick={loadStats} className="rounded-full bg-gray-100 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-200 transition-colors">
            Попробовать снова
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm text-center">
            <div className="mb-3 flex h-10 w-10 mx-auto items-center justify-center rounded-full bg-accent/10">
              <Check className="h-5 w-5 text-accent" />
            </div>
            <p className="text-sm text-gray-500">Выполнено заказов</p>
            <p className="text-2xl font-bold text-gray-900">{stats?.completedOrders ?? 0}</p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm text-center">
            <div className="mb-3 flex h-10 w-10 mx-auto items-center justify-center rounded-full bg-accent/10">
              <Wallet className="h-5 w-5 text-accent" />
            </div>
            <p className="text-sm text-gray-500">Мой заработок</p>
            <p className="text-2xl font-bold text-gray-900">{formatPrice(stats?.personalEarnings, false) || "0 ₽"}</p>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm text-center">
            <div className="mb-3 flex h-10 w-10 mx-auto items-center justify-center rounded-full bg-accent/10">
              <Star className="h-5 w-5 text-accent" />
            </div>
            <p className="text-sm text-gray-500">Средняя оценка</p>
            {stats?.avgRating ? (
              <p className="text-2xl font-bold text-gray-900">{stats.avgRating} <span className="text-sm font-normal text-gray-400">из {stats.ratedOrders}</span></p>
            ) : (
              <p className="text-lg text-gray-400">Нет оценок</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
