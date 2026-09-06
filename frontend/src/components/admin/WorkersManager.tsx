"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Edit2, Trash2, Check, X, Loader2, RefreshCw,
  User, Phone, Mail, AtSign, Eye, EyeOff,
} from "lucide-react";
import {
  getWorkers, createWorker, updateWorker, deleteWorker,
} from "@/lib/api/services";
import type { Worker, UserRole } from "@/lib/types/order";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "./ConfirmDialog";
import { telegramUrl } from "@/constants/contacts";
import { ROLE } from "@/constants/statuses";

export function WorkersManager() {
  const { toast } = useToast();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    danger?: boolean;
    action: () => void;
  } | null>(null);

  // Create form
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newTelegram, setNewTelegram] = useState("");
  const [newRole, setNewRole] = useState<UserRole>(ROLE.WORKER);
  const [newPassword, setNewPassword] = useState("");

  // Edit form
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editTelegram, setEditTelegram] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);

  // Collapsible sections
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    [ROLE.WORKER]: true,
    [ROLE.MANAGER]: true,
    [ROLE.ADMIN]: true,
  });

  const toggleSection = (role: string) => {
    setExpandedSections((prev) => ({ ...prev, [role]: !prev[role] }));
  };

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getWorkers(true);
      setWorkers(data);
    } catch (err) {
      console.error("Failed to load workers:", err);
      setError("Не удалось загрузить список сотрудников");
      setWorkers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadWorkers(); }, [loadWorkers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setPendingAction("create");
    try {
      await createWorker({
        name: newName.trim(),
        phone: newPhone.trim() || undefined,
        email: newEmail.trim() || undefined,
        telegram: newTelegram.trim() || undefined,
        role: newRole,
        password: newPassword.trim() || undefined,
      });
      setNewName(""); setNewPhone(""); setNewEmail(""); setNewTelegram(""); setNewRole(ROLE.WORKER); setNewPassword("");
      setShowForm(false);
      loadWorkers();
    } catch (err: any) {
      toast(err?.message || "Не удалось создать сотрудника", "error");
    } finally {
      setPendingAction(null);
    }
  };

  const startEdit = (worker: Worker) => {
    setEditingId(worker.id);
    setEditName(worker.name);
    setEditPhone(worker.phone || "");
    setEditEmail(worker.email || "");
    setEditTelegram(worker.telegram || "");
    setEditPassword("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName(""); setEditPhone(""); setEditEmail(""); setEditTelegram(""); setEditPassword(""); setShowEditPassword(false);
  };

  const saveEdit = async (id: string) => {
    if (!editName.trim()) return;
    setPendingAction(id);
    try {
      await updateWorker(id, {
        name: editName.trim(),
        phone: editPhone.trim() || undefined,
        email: editEmail.trim() || undefined,
        telegram: editTelegram.trim() || null,
        password: editPassword.trim() || undefined,
      });
      cancelEdit();
      loadWorkers();
    } catch (err: any) {
      toast(err?.message || "Не удалось обновить", "error");
    } finally {
      setPendingAction(null);
    }
  };

  const handleDeactivate = async (id: string) => {
    setConfirmAction({
      title: "Деактивировать сотрудника?",
      message: "Сотрудник потеряет доступ к системе. Его можно будет восстановить.",
      danger: true,
      action: async () => {
        setPendingAction(id);
        try {
          await updateWorker(id, { isActive: false });
          loadWorkers();
        } catch (err: any) {
          toast(err?.message || "Не удалось деактивировать", "error");
        } finally {
          setPendingAction(null);
        }
      },
    });
  };

  const handleRestore = async (id: string) => {
    setPendingAction(id);
    try {
      await updateWorker(id, { isActive: true });
      loadWorkers();
    } catch (err: any) {
      toast(err?.message || "Не удалось восстановить", "error");
    } finally {
      setPendingAction(null);
    }
  };

  const handleDelete = async (id: string) => {
    setConfirmAction({
      title: "Удалить сотрудника?",
      message: "Сотрудник будет полностью удалён из базы. Это действие нельзя отменить.",
      danger: true,
      action: async () => {
        setPendingAction(id);
        try {
          await deleteWorker(id);
          loadWorkers();
        } catch (err: any) {
          toast(err?.message || "Не удалось удалить", "error");
        } finally {
          setPendingAction(null);
        }
      },
    });
  };

  const resetForm = () => {
    setNewName(""); setNewPhone(""); setNewEmail(""); setNewTelegram(""); setNewRole(ROLE.WORKER); setNewPassword("");
  };

  const activeCount = workers.filter((w) => w.isActive).length;
  const inactiveCount = workers.filter((w) => !w.isActive).length;

  const roleGroups = [
    { role: ROLE.WORKER, label: "Работники", icon: "🔧" },
    { role: ROLE.MANAGER, label: "Менеджеры", icon: "👤" },
    { role: ROLE.ADMIN, label: "Администраторы", icon: "🛡" },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Сотрудники</h2>
          <p className="text-sm text-gray-500">{activeCount} активных · {inactiveCount} неактивных</p>
        </div>
        <div className="flex flex-wrap md:flex-nowrap gap-2">
          <button onClick={loadWorkers}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Обновить
          </button>
          <button onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover transition-colors">
            <Plus className="h-4 w-4" /> Добавить сотрудника
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="flex gap-3 text-xs text-gray-500">
        <span>{activeCount} активных</span>
        <span>·</span>
        <span>{inactiveCount} неактивных</span>
      </div>

      {/* Create Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <form onSubmit={handleCreate} className="rounded-2xl bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Новый сотрудник</h3>
                <button type="button" onClick={() => { setShowForm(false); resetForm(); }}
                  className="flex items-center justify-center rounded-lg p-1.5 hover:bg-gray-100">
                  <X className="h-4 w-4 text-gray-400" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-500">Имя *</label>
                  <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} required placeholder="Иван Иванов"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/30" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-500">Телефон</label>
                  <input type="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+7 (999) 123-45-67"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/30" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-500">Telegram</label>
                  <input type="text" value={newTelegram} onChange={(e) => setNewTelegram(e.target.value)} placeholder="@username"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/30" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-500">Email</label>
                  <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="ivan@mail.ru"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/30" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-500">Роль</label>
                  <select value={newRole} onChange={(e) => setNewRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/30">
                    <option value={ROLE.WORKER}>Исполнитель</option>
                    <option value={ROLE.MANAGER}>Менеджер</option>
                    <option value={ROLE.ADMIN}>Администратор</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-500">Пароль</label>
                  <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Минимум 6 символов"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent/30" />
                </div>
                <div className="flex items-end sm:col-span-2">
                  <button type="submit" disabled={pendingAction === "create" || !newName.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-40">
                    {pendingAction === "create" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Добавить"}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-accent" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white py-16 shadow-sm">
          <p className="text-sm text-gray-500">{error}</p>
          <button onClick={loadWorkers} className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-200 transition-colors">
            Попробовать снова
          </button>
        </div>
      ) : workers.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white py-16 shadow-sm">
          <User className="h-10 w-10 text-gray-300" />
          <p className="text-sm text-gray-500">Сотрудников пока нет</p>
          <button onClick={() => setShowForm(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover transition-colors">
            <Plus className="h-4 w-4" /> Добавить первого
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {roleGroups.map(({ role, label }) => {
            const roleWorkers = workers.filter((w) => (w.role || ROLE.WORKER) === role);
            if (roleWorkers.length === 0) return null;
            const isExpanded = expandedSections[role] !== false;

            return (
              <div key={role} className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                {/* Section header */}
                <button
                  onClick={() => toggleSection(role)}
                  className="flex w-full items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-ink">{label}</h3>
                    <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">{roleWorkers.length}</span>
                  </div>
                  <svg className={`h-4 w-4 text-gray-400 transition-transform ${isExpanded ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Section content */}
                {isExpanded && (
                  <div className="border-t border-gray-100 p-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {roleWorkers.map((worker) => {
                        const isEditing = editingId === worker.id;
                        const isPending = pendingAction === worker.id;

                        return (
                          <motion.div key={worker.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                            className={`rounded-xl border p-4 transition-all duration-200 hover:shadow-md ${worker.isActive ? "border-gray-200 bg-white" : "border-red-200 bg-red-50/30"}`}>
                            {isEditing ? (
                              <div className="flex flex-col gap-3">
                                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm transition-all focus:border-accent focus:outline-none" placeholder="Имя" autoFocus />
                                <input type="tel" value={editPhone} onChange={(e) => setEditPhone(e.target.value)}
                                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm transition-all focus:border-accent focus:outline-none" placeholder="Телефон" />
                                <input type="text" value={editTelegram} onChange={(e) => setEditTelegram(e.target.value)}
                                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm transition-all focus:border-accent focus:outline-none" placeholder="Телефонограм" />
                                <input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)}
                                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm transition-all focus:border-accent focus:outline-none" placeholder="Эл. почта" />
                                <div className="relative">
                                  <input type={showEditPassword ? "text" : "password"} value={editPassword} onChange={(e) => setEditPassword(e.target.value)}
                                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 pr-9 text-sm transition-all focus:border-accent focus:outline-none" placeholder="Новый пароль (оставьте пустым)" />
                                  <button type="button" onClick={() => setShowEditPassword(!showEditPassword)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                                    {showEditPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                  </button>
                                </div>
                                <div className="flex gap-2">
                                  <button onClick={() => saveEdit(worker.id)} disabled={isPending || !editName.trim()}
                                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-green-500 px-3 py-1.5 text-xs font-medium text-white transition-all hover:bg-green-600 active:scale-95 disabled:opacity-40">
                                    {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                                    Сохранить
                                  </button>
                                  <button onClick={cancelEdit} disabled={isPending}
                                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-200 px-3 py-1.5 text-xs font-medium text-ink transition-all hover:bg-gray-300 active:scale-95 disabled:opacity-40">
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="text-sm font-semibold text-ink truncate">{worker.name}</h4>
                                  <span className={`h-2 w-2 rounded-full shrink-0 ${worker.isActive ? "bg-green-500" : "bg-red-400"}`} />
                                </div>

                                <div className="space-y-1 mb-3">
                                  {worker.phone && (
                                    <a href={`tel:${worker.phone.replace(/\D/g, "")}`} className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-accent transition-colors">
                                      <Phone className="h-3 w-3 text-gray-400 shrink-0" />
                                      <span className="truncate">{worker.phone}</span>
                                    </a>
                                  )}
                                  {worker.telegram && (
                                    <a href={telegramUrl(worker.telegram)} target="_blank" rel="noopener noreferrer"
                                      className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-accent transition-colors">
                                      <AtSign className="h-3 w-3 text-gray-400 shrink-0" />
                                      <span className="truncate">{worker.telegram}</span>
                                    </a>
                                  )}
                                  {worker.email && (
                                    <a href={`mailto:${worker.email}`} className="flex items-center gap-1.5 text-xs text-gray-600 hover:text-accent transition-colors">
                                      <Mail className="h-3 w-3 text-gray-400 shrink-0" />
                                      <span className="truncate">{worker.email}</span>
                                    </a>
                                  )}
                                </div>

                                <div className="flex gap-1.5 pt-2 border-t border-gray-100">
                                  <button onClick={() => startEdit(worker)}
                                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-gray-100 px-2 py-1.5 text-[11px] font-medium text-ink transition-all hover:bg-gray-200 active:scale-95">
                                    <Edit2 className="h-2.5 w-2.5" /> Изм.
                                  </button>
                                  {worker.isActive ? (
                                    <button onClick={() => handleDeactivate(worker.id)} disabled={isPending}
                                      className="inline-flex items-center justify-center rounded-lg bg-red-50 px-2 py-1.5 text-[11px] font-medium text-red-600 transition-all hover:bg-red-100 active:scale-95 disabled:opacity-40">
                                      {isPending ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Trash2 className="h-2.5 w-2.5" />}
                                    </button>
                                  ) : (
                                    <>
                                      <button onClick={() => handleRestore(worker.id)} disabled={isPending}
                                        className="inline-flex items-center justify-center rounded-lg bg-green-50 px-2 py-1.5 text-[11px] font-medium text-green-600 transition-all hover:bg-green-100 active:scale-95 disabled:opacity-40">
                                        {isPending ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Check className="h-2.5 w-2.5" />}
                                      </button>
                                      <button onClick={() => handleDelete(worker.id)} disabled={isPending}
                                        className="inline-flex items-center justify-center rounded-lg bg-red-50 px-2 py-1.5 text-[11px] font-medium text-red-600 transition-all hover:bg-red-100 active:scale-95 disabled:opacity-40">
                                        {isPending ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <Trash2 className="h-2.5 w-2.5" />}
                                      </button>
                                    </>
                                  )}
                                </div>
                              </>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <ConfirmDialog
        open={!!confirmAction}
        title={confirmAction?.title ?? ""}
        message={confirmAction?.message ?? ""}
        danger={confirmAction?.danger}
        onConfirm={() => { confirmAction?.action(); setConfirmAction(null); }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
