"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Trash2, Edit3, X, Check, Loader2, RefreshCw,
} from "lucide-react";
import {
  getExpenses, createExpense, updateExpense, deleteExpense, getFinanceSummary,
  type Expense, type FinanceSummary,
} from "@/lib/api/finance";
import { getWorkers } from "@/lib/api/services";
import { formatPrice } from "@/lib/utils";
import { ConfirmDialog } from "./ConfirmDialog";
import { EXPENSE_COLORS } from "@/constants/colors";

const EXPENSE_CATEGORIES = [
  { value: "WORKER_WAGE", label: "Оплата труда", color: EXPENSE_COLORS.WORKER_WAGE },
  { value: "MATERIALS", label: "Материалы", color: EXPENSE_COLORS.MATERIALS },
  { value: "TRANSPORT", label: "Транспорт", color: EXPENSE_COLORS.TRANSPORT },
  { value: "RENT", label: "Аренда", color: EXPENSE_COLORS.RENT },
  { value: "PROMO_COMMISSION", label: "Комиссия промокода", color: EXPENSE_COLORS.PROMO_COMMISSION },
  { value: "OTHER", label: "Прочее", color: EXPENSE_COLORS.OTHER },
] as const;

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.value, c.label])
);
const CATEGORY_COLORS: Record<string, string> = Object.fromEntries(
  EXPENSE_CATEGORIES.map((c) => [c.value, c.color])
);

export function FinanceDashboard() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [workers, setWorkers] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  // Form state
  const [formCategory, setFormCategory] = useState("WORKER_WAGE");
  const [formAmount, setFormAmount] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formDate, setFormDate] = useState(new Date().toISOString().split("T")[0]);
  const [formWorkerId, setFormWorkerId] = useState("");
  const [formSaving, setFormSaving] = useState(false);

  // Filters
  const [filterCategory, setFilterCategory] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [expRes, wrkRes] = await Promise.all([
        getExpenses({ limit: 200 }),
        getWorkers(),
      ]);
      setExpenses(expRes.data);
      setWorkers(wrkRes.map((w: any) => ({ id: w.id, name: w.name })));
    } catch (e) {
      console.error("Failed to load finance data", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const resetForm = () => {
    setFormCategory("WORKER_WAGE");
    setFormAmount("");
    setFormDescription("");
    setFormDate(new Date().toISOString().split("T")[0]);
    setFormWorkerId("");
    setEditingId(null);
    setShowForm(false);
  };

  const handleSave = async () => {
    if (!formAmount || !formDescription) return;
    setFormSaving(true);
    try {
      const payload = {
        category: formCategory,
        amount: Number(formAmount),
        description: formDescription,
        date: formDate,
        workerId: formWorkerId || undefined,
      };
      if (editingId) {
        await updateExpense(editingId, payload);
      } else {
        await createExpense(payload);
      }
      resetForm();
      await fetchData();
    } catch (e) {
      console.error("Failed to save expense", e);
    } finally {
      setFormSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteExpense(deleteTarget);
      setDeleteTarget(null);
      await fetchData();
    } catch (e) {
      console.error("Failed to delete expense", e);
    }
  };

  const startEdit = (exp: Expense) => {
    setEditingId(exp.id);
    setFormCategory(exp.category);
    setFormAmount(exp.amount);
    setFormDescription(exp.description);
    setFormDate(exp.date.split("T")[0]);
    setFormWorkerId(exp.workerId || "");
    setShowForm(true);
  };

  const filteredExpenses = expenses.filter((e) => {
    if (filterCategory && e.category !== filterCategory) return false;
    if (filterDateFrom && e.date < filterDateFrom) return false;
    if (filterDateTo && e.date > filterDateTo + "T23:59:59.999Z") return false;
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Расходы</h2>
        <button onClick={fetchData}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Обновить
        </button>
      </div>

      {/* Filters + Add button */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm"
            >
              <option value="">Все категории</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <input
              type="date"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm"
            />
            <input
              type="date"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm"
            />
            <div className="flex-1" />
            <button
              onClick={() => { resetForm(); setShowForm(true); }}
              className="flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Добавить расход
            </button>
          </div>

          {/* Inline Form */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="rounded-2xl border border-accent/20 bg-accent/5 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink">
                      {editingId ? "Редактировать расход" : "Новый расход"}
                    </h3>
                    <button onClick={resetForm} className="text-ink-light hover:text-ink">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-light">Категория</label>
                      <select
                        value={formCategory}
                        onChange={(e) => setFormCategory(e.target.value)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
                      >
                        {EXPENSE_CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>{c.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-light">Сумма (₽)</label>
                      <input
                        type="number"
                        value={formAmount}
                        onChange={(e) => setFormAmount(e.target.value)}
                        placeholder="0"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-light">Дата</label>
                      <input
                        type="date"
                        value={formDate}
                        onChange={(e) => setFormDate(e.target.value)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium text-ink-light">Описание</label>
                      <input
                        type="text"
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        placeholder="За что расход?"
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-light">Работник (необязательно)</label>
                      <select
                        value={formWorkerId}
                        onChange={(e) => setFormWorkerId(e.target.value)}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">—</option>
                        {workers.map((w) => (
                          <option key={w.id} value={w.id}>{w.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      onClick={resetForm}
                      className="rounded-lg px-3 py-1.5 text-sm text-ink-light hover:text-ink"
                    >
                      Отмена
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={formSaving || !formAmount || !formDescription}
                      className="flex items-center gap-1.5 rounded-lg bg-accent px-4 py-1.5 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-50"
                    >
                      {formSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      {editingId ? "Сохранить" : "Добавить"}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Expenses Table */}
          <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs font-medium text-ink-light">
                  <th className="px-4 py-3">Дата</th>
                  <th className="px-4 py-3">Категория</th>
                  <th className="px-4 py-3 text-right">Сумма</th>
                  <th className="px-4 py-3">Описание</th>
                  <th className="px-4 py-3">Работник</th>
                  <th className="px-4 py-3 text-right">Действия</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-ink-light">
                      Нет записей
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => (
                    <tr key={exp.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                      <td className="px-4 py-3 text-ink">{new Date(exp.date).toLocaleDateString("ru-RU")}</td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                          style={{ color: CATEGORY_COLORS[exp.category], backgroundColor: CATEGORY_COLORS[exp.category] + "15" }}
                        >
                          {CATEGORY_LABELS[exp.category] || exp.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-ink">{formatPrice(Number(exp.amount), false)}</td>
                      <td className="px-4 py-3 text-ink-light">{exp.description}</td>
                      <td className="px-4 py-3 text-ink-light">{exp.worker?.name || "—"}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => startEdit(exp)}
                            className="rounded p-1 text-ink-light hover:bg-gray-100 hover:text-ink"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(exp.id)}
                            className="rounded p-1 text-ink-light hover:bg-red-50 hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Удалить расход?"
        message="Это действие нельзя отменить."
        danger
      />
    </div>
  );
}
