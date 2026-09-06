"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Ticket, Copy, Check, X, RefreshCw, Loader2 } from "lucide-react";
import {
  getPromoCodes, createPromoCode, updatePromoCode, deletePromoCode,
  type PromoCode, type CreatePromoCodeInput,
} from "@/lib/api/admin-promocodes";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";

// BLOCK-50: Промокоды — CRUD интерфейс

const COPIED_FEEDBACK_MS = 2000;

const EMPTY_FORM: CreatePromoCodeInput = {
  code: "",
  description: "",
  discountType: "fixed",
  discountValue: 0,
  commissionType: "fixed",
  commissionValue: 0,
};

export function PromoCodeManager() {
  const { toast } = useToast();
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PromoCode | null>(null);
  const [form, setForm] = useState<CreatePromoCodeInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<PromoCode | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { page: String(page), limit: "20" };
      if (search) params.search = search;
      const res = await getPromoCodes(params);
      setPromoCodes(res.data);
      setTotalPages(res.meta.totalPages);
    } catch {
      toast("Ошибка загрузки промокодов", "error");
    } finally {
      setLoading(false);
    }
  }, [page, search, toast]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (p: PromoCode) => {
    setEditing(p);
    setForm({
      code: p.code,
      description: p.description || "",
      discountType: p.discountType,
      discountValue: Number(p.discountValue),
      commissionType: p.commissionType,
      commissionValue: Number(p.commissionValue),
      maxUses: p.maxUses || undefined,
      expiresAt: p.expiresAt || undefined,
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.code.trim()) {
      toast("Введите промокод", "error");
      return;
    }
    if (form.discountValue <= 0) {
      toast("Укажите сумму скидки", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updatePromoCode(editing.id, form);
        toast("Промокод обновлён", "success");
      } else {
        await createPromoCode(form);
        toast("Промокод создан", "success");
      }
      setShowForm(false);
      load();
    } catch (err: any) {
      toast(err.message || "Ошибка сохранения", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    try {
      await deletePromoCode(confirmDelete.id);
      toast("Промокод удалён", "success");
      setConfirmDelete(null);
      load();
    } catch {
      toast("Ошибка удаления", "error");
    }
  };

  const copyCode = async (code: string, id: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), COPIED_FEEDBACK_MS);
    } catch {
      toast("Не удалось скопировать", "error");
    }
  };

  const formatDiscount = (p: PromoCode) => {
    return p.discountType === "percent"
      ? `${p.discountValue}%`
      : `${Number(p.discountValue).toLocaleString("ru-RU")} ₽`;
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Промокоды</h2>
        <div className="flex flex-wrap md:flex-nowrap gap-2">
          <button onClick={load}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Обновить
          </button>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover transition-colors"
          >
            <Plus className="h-4 w-4" />
            Создать промокод
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Поиск по коду или описанию..."
          className="w-full rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm text-gray-700 outline-none transition-colors focus:border-accent focus:bg-white"
        />
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white shadow-sm overflow-x-auto">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-accent" />
          </div>
        ) : promoCodes.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16">
            <Ticket className="h-10 w-10 text-gray-300" />
            <p className="text-sm text-gray-500">Промокодов пока нет</p>
            <p className="text-xs text-gray-400">Создайте первый промокод</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs font-medium uppercase tracking-wider text-gray-400">
                <th className="px-4 py-3">Код</th>
                <th className="px-4 py-3">Описание</th>
                <th className="px-4 py-3">Скидка</th>
                <th className="px-4 py-3">Комиссия</th>
                <th className="px-4 py-3">Использований</th>
                <th className="px-4 py-3">Срок</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3 text-right">Действия</th>
              </tr>
            </thead>
            <tbody>
              {promoCodes.map((p) => (
                <tr key={p.id} className="border-b border-gray-50 transition-colors hover:bg-gray-50/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <code className="rounded bg-gray-100 px-2 py-0.5 text-xs font-mono font-semibold text-gray-700">{p.code}</code>
                      <button
                        onClick={() => copyCode(p.code, p.id)}
                        className="text-gray-400 hover:text-accent transition-colors"
                        title="Копировать"
                      >
                        {copiedId === p.id ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">{p.description || "—"}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{formatDiscount(p)}</td>
                  <td className="px-4 py-3 text-gray-700">
                    {Number(p.commissionValue) > 0
                      ? p.commissionType === "percent"
                        ? `${p.commissionValue}% от оплаты`
                        : `${Number(p.commissionValue).toLocaleString("ru-RU")} ₽`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {p.useCount}{p.maxUses ? ` / ${p.maxUses}` : ""}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {p.expiresAt ? new Date(p.expiresAt).toLocaleDateString("ru-RU") : "Бессрочно"}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                      p.isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
                    }`}>
                      {p.isActive ? "Активен" : "Неактивен"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEdit(p)}
                        className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-accent transition-colors"
                        title="Редактировать"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </button>
                      <button
                        onClick={() => setConfirmDelete(p)}
                        className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                        title="Удалить"
                      >
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 disabled:opacity-40">Назад</button>
            <span className="text-xs text-gray-400">{page} / {totalPages}</span>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="rounded-md px-3 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 disabled:opacity-40">Далее</button>
          </div>
        )}
      </div>

      {/* ─── Create/Edit Modal ──────────────────────────────────────────── */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-gray-900">
                {editing ? "Редактировать промокод" : "Новый промокод"}
              </h3>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-col gap-4">
              {/* Code */}
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Промокод *</label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })}
                  placeholder="SALE10"
                  maxLength={30}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-mono uppercase outline-none focus:border-accent"
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-500">Описание</label>
                <input
                  type="text"
                  value={form.description || ""}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Скидка 10% для новых клиентов"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </div>

              {/* Discount */}
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Скидка</p>
                <div className="flex gap-3">
                  <select
                    value={form.discountType}
                    onChange={(e) => setForm({ ...form, discountType: e.target.value as "fixed" | "percent" })}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                  >
                    <option value="fixed">Фикс (₽)</option>
                    <option value="percent">Процент (%)</option>
                  </select>
                  <input
                    type="number"
                    value={form.discountValue || ""}
                    onChange={(e) => setForm({ ...form, discountValue: Number(e.target.value) })}
                    min={1}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                    placeholder={form.discountType === "fixed" ? "Сумма в ₽" : "Процент"}
                  />
                </div>
              </div>

              {/* Commission */}
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Комиссия распространителю</p>
                <div className="flex flex-col gap-3">
                  <div className="flex gap-3">
                    <select
                      value={form.commissionType}
                      onChange={(e) => setForm({ ...form, commissionType: e.target.value as "fixed" | "percent" })}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                    >
                      <option value="fixed">Фикс (₽)</option>
                      <option value="percent">Процент (%)</option>
                    </select>
                    <input
                      type="number"
                      value={form.commissionValue || ""}
                      onChange={(e) => setForm({ ...form, commissionValue: Number(e.target.value) })}
                      min={0}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                      placeholder={form.commissionType === "fixed" ? "Сумма в ₽" : "Процент"}
                    />
                  </div>
                  {form.commissionType === "percent" && (
                    <p className="text-xs text-gray-400">Расчёт от суммы оплаты (после скидки)</p>
                  )}
                </div>
              </div>

              {/* Limits */}
              <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Ограничения</p>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="mb-1 block text-xs text-gray-400">Лимит использований</label>
                    <input
                      type="number"
                      value={form.maxUses || ""}
                      onChange={(e) => setForm({ ...form, maxUses: e.target.value ? Number(e.target.value) : undefined })}
                      min={1}
                      placeholder="Без лимита"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="mb-1 block text-xs text-gray-400">Срок действия</label>
                    <input
                      type="datetime-local"
                      value={form.expiresAt ? form.expiresAt.slice(0, 16) : ""}
                      onChange={(e) => setForm({ ...form, expiresAt: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowForm(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-gray-500 hover:bg-gray-100 transition-colors">Отмена</button>
              <button
                onClick={handleSave}
                disabled={saving || !form.code.trim() || form.discountValue <= 0}
                className="rounded-lg bg-accent px-5 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-accent-deep disabled:opacity-40"
              >
                {saving ? "Сохранение..." : editing ? "Сохранить" : "Создать"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Delete Confirm ─────────────────────────────────────────────── */}
      <ConfirmDialog
        open={!!confirmDelete}
        title="Удалить промокод?"
        message={`Промокод «${confirmDelete?.code}» будет удалён навсегда.`}
        confirmLabel="Удалить"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
