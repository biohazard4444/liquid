"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2, Plus, Save, RotateCcw } from "lucide-react";
import { createAdminOrder } from "@/lib/api/services";
import { clearAuthSession } from "@/lib/admin/auth";
import type { CreateAdminOrderInput } from "@/lib/types/order";
import { serviceNames, additionalServiceNames } from "@/constants/calculator-data";
import { calcAreaTotal, calcAdditionalTotal, calcTotalPrice } from "@/lib/calculator-utils";
import { useServicesContext } from "@/components/layout/ServicesProvider";
import { toLocalISO } from "@/lib/utils";
import { OrderDateTimePicker } from "@/components/ui/DateTimePicker";
import { useScrollLock } from "@/lib/hooks/useScrollLock";
import { useToast } from "@/components/ui/Toast";
import { ConfirmDialog } from "./ConfirmDialog";
import { AdminPhoneInput } from "@/components/ui/PhoneInput";
import { formatPhone } from "@/constants/contacts";

const fieldBase = "w-full rounded-lg px-2.5 py-1 text-sm outline-none transition-all duration-150 bg-transparent";
const fieldEdit = fieldBase + " border-none focus:bg-accent/10 focus:ring-1 focus:ring-accent/30";
const fieldEditSelect = fieldEdit + " appearance-none cursor-pointer";
const fieldEditTextarea = fieldEdit + " resize-none";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-3">{title}</h3>
      {children}
    </div>
  );
}

export function AddOrderForm({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { toast } = useToast();
  const { getAreaPrice, getAddonPrice } = useServicesContext();
  const panelRef = useRef<HTMLElement>(null);
  useScrollLock(panelRef);
  const scrollPosRef = useRef(0);
  const prevDirtyRef = useRef(false);

  // Track scroll position
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const onScroll = () => { scrollPosRef.current = el.scrollTop; };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Restore scroll position after re-render that causes layout shift
  useEffect(() => {
    const el = panelRef.current;
    if (el && scrollPosRef.current > 0 && el.scrollTop < scrollPosRef.current - 5) {
      el.scrollTop = scrollPosRef.current;
    }
  });

  // Form state
  const [source, setSource] = useState("");
  const [serviceSlug, setServiceSlug] = useState("standard-cleaning");
  const [propertyType, setPropertyType] = useState("Квартира");
  const [areaValue, setAreaValue] = useState("");
  const [addons, setAddons] = useState<Record<string, number>>({});
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [telegramUsername, setTelegramUsername] = useState("");
  const [scheduledStart, setScheduledStart] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [comment, setComment] = useState("");
  const [quotedPrice, setQuotedPrice] = useState("");
  const [managerNotes, setManagerNotes] = useState("");
  const [promoCode, setPromoCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Press Enter to blur the active input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        const el = document.activeElement;
        if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT")) {
          e.preventDefault();
          (el as HTMLElement).blur();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Phone input ref
  const phoneRef = useRef("");
  const nameRef = useRef("");

  // Confirm dialog
  const [confirmAction, setConfirmAction] = useState<{
    title: string; message: string; danger?: boolean;
    confirmLabel?: string; cancelLabel?: string;
    action: () => void;
  } | null>(null);

  const markDirty = useCallback(() => setIsDirty(true), []);

  const [manualPrice, setManualPrice] = useState(false);

  // Auto-calculate price
  const calculatedPrice = calcTotalPrice(
    calcAreaTotal(serviceSlug, areaValue ? Number(areaValue) : 0, getAreaPrice),
    calcAdditionalTotal(addons, getAddonPrice)
  );

  // Sync price with calculation unless manually set
  useEffect(() => {
    if (!manualPrice) {
      setQuotedPrice(calculatedPrice > 0 ? String(calculatedPrice) : "");
    }
  }, [calculatedPrice, manualPrice]);

  const handleReset = () => {
    setConfirmAction({
      title: "Сбросить?",
      message: "Все введённые данные будут потеряны.",
      danger: true,
      confirmLabel: "Сбросить",
      cancelLabel: "Отмена",
      action: () => {
        setSource("");
        setServiceSlug("standard-cleaning");
        setPropertyType("Квартира");
        setAreaValue("");
        setAddons({});
        setCustomerName("");
        setCustomerPhone("");
        setCustomerEmail("");
        setTelegramUsername("");
        setScheduledStart("");
        setAddressLine1("");
        setComment("");
        setQuotedPrice("");
        setManagerNotes("");
        setManualPrice(false);
        setIsDirty(false);
      },
    });
  };

  const handleClose = () => {
    if (isDirty) {
      setConfirmAction({
        title: "Несохранённые изменения",
        message: "Сохранить изменения перед закрытием?",
        danger: false,
        confirmLabel: "Создать и закрыть",
        cancelLabel: "Вернуться",
        action: () => handleSubmit(),
      });
    } else {
      onClose();
    }
  };

  const handleSubmit = async () => {
    const name = customerName || nameRef.current;
    const phone = customerPhone || phoneRef.current;
    if (!name.trim() || !phone.trim()) {
      toast("Заполните обязательные поля", "error");
      return;
    }
    setSubmitting(true);
    try {
      const selectedAddons = Object.entries(addons)
        .filter(([, qty]) => qty > 0)
        .map(([slug, qty]) => ({ slug, qty }));
      const currentPhone = phoneRef.current || customerPhone;
      const input: CreateAdminOrderInput = {
        serviceSlug,
        propertyType: propertyType || undefined,
        customerName: name.trim(),
        customerPhone: formatPhone(currentPhone),
        customerEmail: customerEmail || undefined,
        telegramUsername: telegramUsername || undefined,
        scheduledStart: scheduledStart ? toLocalISO(scheduledStart) : new Date().toISOString().slice(0, 16),
        areaValue: areaValue ? Number(areaValue) : undefined,
        addons: selectedAddons.length > 0 ? selectedAddons : undefined,
        addressLine1: addressLine1 || undefined,
        comment: comment || undefined,
        quotedPrice: quotedPrice ? Number(quotedPrice) : (calculatedPrice > 0 ? calculatedPrice : undefined),
        managerNotes: managerNotes || undefined,
        promoCode: promoCode || undefined,
      };
      await createAdminOrder(input);
      toast("Заявка создана", "success");
      onCreated();
      onClose();
    } catch (err: any) {
      if (err?.status === 401) {
        clearAuthSession();
        window.location.reload();
        return;
      }
      toast(err?.message || "Ошибка создания заявки", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const addonOptions = Object.entries(additionalServiceNames);

  return (
    <>
      <AnimatePresence>
        <motion.div key="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 bg-black/30" onClick={handleClose} />

        <motion.aside key="panel"
          ref={panelRef as React.RefObject<HTMLElement>}
          initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 30, stiffness: 300 }}
          className="fixed right-0 top-0 z-50 h-full w-full max-w-[480px] bg-white shadow-2xl overflow-y-auto overflow-x-hidden"
        >
          <div className="p-5 space-y-3">
            {/* Sticky header */}
            <div className="sticky top-0 z-10 -mx-5 -mt-5 bg-white/95 backdrop-blur-sm pb-3 pt-4 px-5">
              <div className="flex items-center gap-3">
                <h2 className="text-base font-bold text-gray-900 tracking-tight">Новая заявка</h2>
                <div className="flex-1 min-w-0" />
                <div className="flex items-center gap-1.5 shrink-0">
                  {isDirty && (
                    <button onClick={handleReset} title="Сбросить"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button onClick={() => handleSubmit()} disabled={submitting || (!customerName && !nameRef.current) || (!customerPhone && !phoneRef.current)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50 transition-colors shadow-sm shadow-accent/20">
                    {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                    {submitting ? "Создание..." : "Создать"}
                  </button>
                  <button onClick={handleClose} className="rounded-md p-1.5 text-gray-300 hover:text-gray-500 hover:bg-gray-100 transition-colors">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Источник */}
            <Section title="Источник">
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400 w-20 shrink-0">Откуда</span>
                <input defaultValue={source}
                  onBlur={(e) => { setSource(e.target.value); markDirty(); }}
                  className={fieldEdit + " max-w-[280px]"}
                  placeholder="Сайт, Instagram, Звонок..." />
              </div>
            </Section>

            {/* Информация */}
            <Section title="Информация">
              <div className="space-y-2.5">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-20 shrink-0">Имя *</span>
                    <input defaultValue={customerName}
                      onBlur={(e) => { setCustomerName(e.target.value); nameRef.current = e.target.value; markDirty(); }}
                      className={fieldEdit + " max-w-[280px] font-semibold"}
                      placeholder="Имя клиента" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-20 shrink-0">Телефон *</span>
                    <AdminPhoneInput value={customerPhone} onChange={(v) => { setCustomerPhone(v); markDirty(); }} phoneRef={phoneRef}
                      className={fieldEdit + " max-w-[280px] font-semibold"} />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-20 shrink-0">Telegram</span>
                  <div className="relative flex-1 max-w-[280px]">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-900 pointer-events-none select-none">@</span>
                    <input defaultValue={telegramUsername.replace(/^@/, "")}
                      onBlur={(e) => { setTelegramUsername("@" + e.target.value.replace(/@/g, "")); markDirty(); }}
                      className={fieldEdit + " pl-6"}
                      placeholder="username" />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-20 shrink-0">Email</span>
                  <input defaultValue={customerEmail}
                    onBlur={(e) => { setCustomerEmail(e.target.value); markDirty(); }}
                    className={fieldEdit + " max-w-[280px]"}
                    placeholder="Не указан" />
                </div>
              </div>
            </Section>

            {/* Заказ */}
            <Section title="Заказ">
              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-20 shrink-0">Услуга</span>
                  <select defaultValue={serviceSlug}
                    onChange={(e) => { setServiceSlug(e.target.value); markDirty(); }}
                    className={fieldEditSelect + " max-w-[280px]"}>
                    {Object.entries(serviceNames).map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-20 shrink-0">Помещение</span>
                  <select value={propertyType}
                    onChange={(e) => { setPropertyType(e.target.value); markDirty(); }}
                    className={fieldEditSelect + " max-w-[280px]"}>
                    <option value="Квартира">Квартира</option>
                    <option value="Дом">Дом</option>
                    <option value="Коммерция">Коммерция</option>
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-20 shrink-0">Площадь</span>
                  <input type="number" defaultValue={areaValue}
                    onBlur={(e) => { setAreaValue(e.target.value); markDirty(); }}
                    className={fieldEdit + " w-24"} placeholder="0" />
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-xs text-gray-400 w-20 shrink-0 mt-0.5">Доп.</span>
                  <div className="max-w-[280px] space-y-1.5">
                    {addonOptions.map(([slug, name]) => (
                      <div key={slug} className="flex items-center gap-2">
                        <label className="flex items-center gap-2 text-xs min-w-0 flex-1 text-gray-700 cursor-pointer">
                          <input type="checkbox" checked={(addons[slug] ?? 0) > 0}
                            onChange={(e) => { setAddons((prev) => ({ ...prev, [slug]: e.target.checked ? 1 : 0 })); markDirty(); }}
                            className="rounded border-gray-300 text-accent focus:ring-accent" />
                          <span className="truncate">{name}</span>
                        </label>
                        {(addons[slug] ?? 0) > 0 && (
                          <input type="number" inputMode="numeric"
                            defaultValue={addons[slug] ?? 1} min={1} max={999}
                            onBlur={(e) => {
                              const raw = e.target.value.replace(/[^\d]/g, "");
                              const val = Math.max(1, Math.min(Number(raw) || 1, 999));
                              setAddons((prev) => ({ ...prev, [slug]: val }));
                              markDirty();
                            }}
                            className="w-8 h-6 text-center text-sm font-medium text-accent bg-transparent outline-none border-0"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-20 shrink-0">Адрес *</span>
                    <input defaultValue={addressLine1}
                      onBlur={(e) => { setAddressLine1(e.target.value); markDirty(); }}
                      className={fieldEdit + " max-w-[280px]"}
                      placeholder="Улица, дом, квартира" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 font-medium mb-1">Дата и время</label>
                  <OrderDateTimePicker value={scheduledStart} onChange={(v) => { setScheduledStart(v); markDirty(); }} />
                </div>
                <div className="flex items-start gap-3">
                  <span className="text-xs text-gray-400 w-20 shrink-0 mt-0.5">Коммент.</span>
                  <textarea defaultValue={comment}
                    onBlur={(e) => { setComment(e.target.value); markDirty(); }}
                    onInput={(e) => {
                      const el = e.currentTarget;
                      el.style.height = "auto";
                      el.style.height = el.scrollHeight + "px";
                    }}
                    className={fieldEditTextarea + " w-full max-w-[280px] overflow-hidden"}
                    placeholder="Комментарий..." rows={2} />
                </div>
              </div>
            </Section>

            {/* Цена */}
            <Section title="Сумма">
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400 w-20 shrink-0">Цена</span>
                <input type="number" value={quotedPrice}
                  onChange={(e) => {
                    setQuotedPrice(e.target.value);
                    setManualPrice(e.target.value !== "");
                    markDirty();
                  }}
                  className={fieldEdit + " w-28"} placeholder="0" />
                <span className="text-sm text-gray-500">₽</span>
              </div>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs text-gray-400 w-20 shrink-0">Промокод</span>
                <input type="text" value={promoCode}
                  onChange={(e) => { setPromoCode(e.target.value); markDirty(); }}
                  className={fieldEdit + " w-28 uppercase"} placeholder="Код" />
              </div>
            </Section>

            {/* Заметки менеджера */}
            <Section title="Заметки менеджера">
              <div className="flex items-start gap-3">
                <textarea defaultValue={managerNotes}
                  onBlur={(e) => { setManagerNotes(e.target.value); markDirty(); }}
                  onInput={(e) => {
                    const el = e.currentTarget;
                    el.style.height = "auto";
                    el.style.height = el.scrollHeight + "px";
                  }}
                  className={fieldEditTextarea + " w-full max-w-[280px] overflow-hidden"}
                  placeholder="Внутренние заметки..." rows={2} />
              </div>
            </Section>
          </div>
        </motion.aside>
      </AnimatePresence>

      {confirmAction && (
        <ConfirmDialog
          open={true}
          title={confirmAction.title}
          message={confirmAction.message}
          danger={confirmAction.danger}
          confirmLabel={confirmAction.confirmLabel}
          cancelLabel={confirmAction.cancelLabel}
          onConfirm={() => { confirmAction.action(); setConfirmAction(null); }}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </>
  );
}
