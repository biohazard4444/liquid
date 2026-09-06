"use client";

import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Save, Loader2, User, Phone, DollarSign,
  FileText, Clock, Users, RotateCcw, XCircle, Check, ChevronDown, Trash2,
} from "lucide-react";
import { updateOrderFull, getWorkers, getAuditLogs, assignWorkers, processOrder, deleteOrder } from "@/lib/api/services";
import type { Order, Worker, AuditLogEntry } from "@/lib/types/order";
import { formatDate, formatPrice, auditActionLabels, getDefaultCallbackTime, toLocalISO, utcToLocalInput } from "@/lib/utils";
import { serviceNames, additionalServiceNames, MIN_PRICE } from "@/constants/calculator-data";
import { formatPhone } from "@/constants/contacts";
import { calcAreaTotal, calcAdditionalTotal, calcTotalPrice, roundPrice } from "@/lib/calculator-utils";
import { useServicesContext } from "@/components/layout/ServicesProvider";
import { DatePicker, TimePicker, CallbackDateTimePicker } from "@/components/ui/DateTimePicker";
import { useToast } from "@/components/ui/Toast";
import { useScrollLock } from "@/lib/hooks/useScrollLock";
import { ConfirmDialog } from "./ConfirmDialog";
import { AdminPhoneInput } from "@/components/ui/PhoneInput";
import { FIELD_LABELS, STATUS_LABELS, FIELD_STATUS_LABELS } from "@/lib/admin/labels";
import { ORDER_STATUS } from "@/constants/statuses";
import { InfoSection } from "./order-detail/InfoSection";
import { DetailsSection } from "./order-detail/DetailsSection";
import { PricingSection } from "./order-detail/PricingSection";
import { WorkersSection } from "./order-detail/WorkersSection";
import { HistorySection } from "./order-detail/HistorySection";

function Badge({ label, color, bg }: { label: string; color: string; bg: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${color} ${bg}`}>
      {label}
    </span>
  );
}

function FieldRow({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-2 text-gray-400">{icon}</div>
      <div className="flex-1 min-w-0">
        <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
        {children}
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-lg px-3 py-1.5 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-gray-50 outline-none transition-colors";
const inputCompact = "rounded-lg px-2.5 py-1 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-gray-50 outline-none transition-colors";
const textareaCls = inputCls + " resize-none";
const selectCls = inputCls;
const readOnlyCls = "text-sm text-gray-900";

const fieldBase = "w-full rounded-lg px-2.5 py-1 text-sm outline-none transition-all duration-150 bg-transparent";
const fieldRo = fieldBase + " border-none cursor-text";
const fieldEdit = fieldBase + " border-none focus:bg-accent/10 focus:ring-1 focus:ring-accent/30";
const fieldRoSelect = fieldRo + " appearance-none";
const fieldEditSelect = fieldEdit + " appearance-none cursor-pointer";
const fieldRoTextarea = fieldRo + " resize-none overflow-hidden min-h-[34px]";
const fieldEditTextarea = fieldEdit + " resize-none";

const SCROLL_RESTORE_TIMEOUT_MS = 1500;

function useAutoResize(value: string, minRows = 1, maxRows = 12) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const resize = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    const style = getComputedStyle(el);
    const lineHeight = parseFloat(style.lineHeight) || 20;
    const paddingTop = parseFloat(style.paddingTop) || 0;
    const paddingBottom = parseFloat(style.paddingBottom) || 0;
    const minH = lineHeight * minRows + paddingTop + paddingBottom;
    const maxH = lineHeight * maxRows + paddingTop + paddingBottom;
    el.style.height = `${Math.min(Math.max(el.scrollHeight, minH), maxH)}px`;
    el.style.overflowY = el.scrollHeight > maxH ? "auto" : "hidden";
  }, [minRows, maxRows]);
  useEffect(() => { resize(); }, [value, resize]);
  return { ref, resize };
}

function AutoResizeTextarea({ value, onChange, placeholder, className, minRows = 1, maxRows = 12 }: {
  value: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  placeholder?: string; className?: string; minRows?: number; maxRows?: number;
}) {
  const { ref, resize } = useAutoResize(value, minRows, maxRows);
  return <textarea ref={ref} value={value} onChange={onChange} onInput={resize}
    className={className} placeholder={placeholder} rows={minRows} />;
}

function CommentField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { ref, resize } = useAutoResize(value, 3, 12);
  return (
    <textarea ref={ref} defaultValue={value} onBlur={(e) => onChange(e.target.value)} onInput={resize}
      rows={3} placeholder="Комментарий..."
      className={fieldEditTextarea + " w-full max-w-[280px]"}
      style={{ scrollBehavior: "smooth", overflowY: "auto" }} />
  );
}

function NotesField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { ref, resize } = useAutoResize(value, 3, 10);
  return (
    <textarea ref={ref} defaultValue={value} onBlur={(e) => onChange(e.target.value)} onInput={resize}
      rows={3} placeholder="Например: ключи у соседа, домофон 12К..."
      className={fieldEditTextarea}
      style={{ scrollBehavior: "smooth", overflowY: "auto" }} />
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
        {icon} {title}
      </h3>
      {children}
    </div>
  );
}

export function OrderDetailPanel({ order, onClose, onUpdated, onProcess }: {
  order: Order | null; onClose: () => void; onUpdated: () => void; onProcess?: (order: Order) => void;
}) {
  const { toast } = useToast();
  const { getAreaPrice, getAddonPrice } = useServicesContext();

  // Use refs for price resolvers to avoid re-triggering effects when context updates
  const getAreaPriceRef = useRef(getAreaPrice);
  const getAddonPriceRef = useRef(getAddonPrice);
  useEffect(() => { getAreaPriceRef.current = getAreaPrice; }, [getAreaPrice]);
  useEffect(() => { getAddonPriceRef.current = getAddonPrice; }, [getAddonPrice]);

  // Track unsaved changes
  const [isDirty, setIsDirty] = useState(false);
  const initialValuesRef = useRef<Record<string, unknown>>({});

  // Editable state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [telegramUsername, setTelegramUsername] = useState("");
  const [serviceSlug, setServiceSlug] = useState("");
  const [areaValue, setAreaValue] = useState<string>("");
  const [addons, setAddons] = useState<Record<string, number>>({});
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [scheduledStart, setScheduledStart] = useState("");
  const [quotedPrice, setQuotedPrice] = useState<string>("");
  const [managerNotes, setManagerNotes] = useState("");
  const [comment, setComment] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [sourceDetail, setSourceDetail] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [reviewRating, setReviewRating] = useState<number | null>(null);
  const [reviewComment, setReviewComment] = useState("");
  const [cleaningStartedAt, setCleaningStartedAt] = useState("");
  const [cleaningFinishedAt, setCleaningFinishedAt] = useState("");
  const [manualPrice, setManualPrice] = useState(false);
  const [calculatedPrice, setCalculatedPrice] = useState(0);
  const [discountPercent, setDiscountPercent] = useState<number | null>(null);
  const [discountAmount, setDiscountAmount] = useState<number | null>(null);
  const [discountSign, setDiscountSign] = useState<-1 | 1>(-1); // -1 = скидка, 1 = наценка
  const [priceFocused, setPriceFocused] = useState(false);

  const panelRef = useRef<HTMLElement>(null);
  const priceInputRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef("");
  const scrollRestoreRef = useRef<number | null>(null);
  const scrollPosRef = useRef(0);

  // Press Enter to blur the active input
  useEffect(() => {
    if (!order) return;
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
  }, [order]);

  // Lock body scroll when panel is open (no event redirect — panel has its own scroll)
  useScrollLock(panelRef, !!order, false);

  // Track actual scroll position from user scrolls
  useEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    const onScroll = () => { scrollPosRef.current = el.scrollTop; };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [order]);

  // Restore scroll position only after explicit save
  useLayoutEffect(() => {
    const el = panelRef.current;
    if (!el) return;
    if (scrollRestoreRef.current != null) {
      el.scrollTop = scrollRestoreRef.current;
      scrollRestoreRef.current = null;
    }
  }, [order]);

  // Saving states
  const [savingClient, setSavingClient] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Workers & audit
  const [workers, setWorkers] = useState<Worker[]>([]);

  interface MergedAuditLog {
    id: string;
    createdAt: string;
    actorNames: string[];
    actionLabels: string[];
    changes: Record<string, { before: unknown; after: unknown }>;
  }
  const [auditLogs, setAuditLogs] = useState<MergedAuditLog[]>([]);
  const [showWorkerPicker, setShowWorkerPicker] = useState(false);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
  const [workerPay, setWorkerPay] = useState<Record<string, { payType: string; payValue: string }>>({});

  const workerMap = new Map(workers.map((w) => [w.id, w.name]));

  const DATETIME_FIELDS = new Set(["scheduledStart", "scheduledEnd", "cleaningStartedAt", "cleaningFinishedAt", "nextFollowUpAt"]);
  const STATUS_FIELDS = new Set(["status", "callProcessStatus", "callStatus", "source"]);

  const resolveValue = (field: string, val: unknown): string => {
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

  // History collapse
  const [showHistory, setShowHistory] = useState(false);

  // Quick action state
  const [activeAction, setActiveAction] = useState<"DECLINED" | "CALLBACK" | "ACCEPTED" | null>(null);
  const [actionComment, setActionComment] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [callbackDate, setCallbackDate] = useState(getDefaultCallbackTime);

  // Confirm dialog
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    danger?: boolean;
    accentLeft?: boolean;
    confirmLabel?: string;
    cancelLabel?: string;
    extraLabel?: string;
    action: () => void;
    onExtra?: () => void;
  } | null>(null);

  // Sync from order prop — only when order ID changes (not on every parent re-render)
  const lastOrderIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!order) return;
    if (lastOrderIdRef.current === order.id) return;
    lastOrderIdRef.current = order.id;
    hasUserEditedRef.current = false;
    setCustomerName(order.customerName);
    setCustomerPhone(order.customerPhone.replace(/\D/g, "").replace(/^7/, "").slice(0, 10));
    setCustomerEmail(order.customerEmail ?? "");
    setTelegramUsername(order.telegramUsername ?? "");
    setServiceSlug(order.serviceSlug);
    setAreaValue(order.areaValue != null ? String(order.areaValue) : "");
    const addonMap: Record<string, number> = {};
    (order.addons ?? []).forEach((a) => { addonMap[a.slug] = a.qty; });
    setAddons(addonMap);
    setAddressLine1(order.addressLine1 ?? "");
    setAddressLine2(order.addressLine2 ?? "");
    setCity(order.city ?? "");
    setScheduledStart(utcToLocalInput(order.scheduledStart));
    setManagerNotes(order.managerNotes ?? "");
    setComment(order.comment ?? "");
    setPropertyType(order.propertyType ?? "");
    setSourceDetail(order.sourceDetail ?? "");
    setCancelReason(order.cancelReason ?? "");
    setReviewRating(order.reviewRating ?? null);
    setReviewComment(order.reviewComment ?? "");
    setCleaningStartedAt(utcToLocalInput(order.cleaningStartedAt));
    setCleaningFinishedAt(utcToLocalInput(order.cleaningFinishedAt));
    setSelectedWorkerIds(order.workers?.map((w) => w.id) ?? []);
    const payMap: Record<string, { payType: string; payValue: string }> = {};
    (order.workers || []).forEach((w: any) => {
      payMap[w.id] = { payType: w.payType || "fixed", payValue: String(w.payValue || "0") };
    });
    setWorkerPay(payMap);
    setIsDirty(false);

    // Calculate what the formula would give us
    const area = order.areaValue ? Number(order.areaValue) : 0;
    const areaTotal = calcAreaTotal(order.serviceSlug, area, getAreaPriceRef.current);
    const additionalTotal = calcAdditionalTotal(addonMap, getAddonPriceRef.current);
    const baseTotal = areaTotal + additionalTotal;
    const formulaPrice = calcTotalPrice(areaTotal, additionalTotal);

    const orderPrice = order.quotedPrice ? Number(order.quotedPrice) : null;
    const isManual = orderPrice != null && orderPrice !== formulaPrice;

    if (isManual && orderPrice != null) {
      setManualPrice(true);
      setQuotedPrice(String(orderPrice));
      const diff = orderPrice - formulaPrice;
      if (diff !== 0 && formulaPrice > 0) {
        const pct = Math.round(Math.abs(diff) / formulaPrice * 100);
        setDiscountPercent(pct);
        setDiscountSign(diff < 0 ? -1 : 1);
        setDiscountAmount(diff);
      } else {
        setDiscountPercent(null);
        setDiscountAmount(null);
      }
    } else {
      setManualPrice(false);
      setQuotedPrice(order.quotedPrice ?? String(formulaPrice));
      setDiscountPercent(null);
      setDiscountAmount(null);
    }

    initialValuesRef.current = {
      customerName: order.customerName,
      customerPhone: order.customerPhone.replace(/\D/g, "").replace(/^7/, "").slice(0, 10),
      customerEmail: order.customerEmail ?? "",
      telegramUsername: order.telegramUsername ?? "",
      serviceSlug: order.serviceSlug,
      areaValue: order.areaValue != null ? String(order.areaValue) : "",
      addressLine1: order.addressLine1 ?? "",
      addressLine2: order.addressLine2 ?? "",
      city: order.city ?? "",
      scheduledStart: utcToLocalInput(order.scheduledStart),
      quotedPrice: order.quotedPrice ?? "",
      managerNotes: order.managerNotes ?? "",
      comment: order.comment ?? "",
      propertyType: order.propertyType ?? "",
      sourceDetail: order.sourceDetail ?? "",
      cancelReason: order.cancelReason ?? "",
      reviewRating: order.reviewRating ?? null,
      reviewComment: order.reviewComment ?? "",
      cleaningStartedAt: utcToLocalInput(order.cleaningStartedAt),
      cleaningFinishedAt: utcToLocalInput(order.cleaningFinishedAt),
      workerPay: payMap,
      selectedWorkerIds: order.workers?.map((w) => w.id) ?? [],
    };
  }, [order]);

  // Track dirty state
  useEffect(() => {
    const iv = initialValuesRef.current;
    if (!iv.customerName && iv.customerName !== "") return; // not initialized
    const changed =
      customerName !== iv.customerName ||
      customerPhone !== iv.customerPhone ||
      customerEmail !== iv.customerEmail ||
      telegramUsername !== iv.telegramUsername ||
      serviceSlug !== iv.serviceSlug ||
      areaValue !== iv.areaValue ||
      addressLine1 !== iv.addressLine1 ||
      addressLine2 !== iv.addressLine2 ||
      city !== iv.city ||
      scheduledStart !== iv.scheduledStart ||
      quotedPrice !== iv.quotedPrice ||
      managerNotes !== iv.managerNotes ||
      comment !== iv.comment ||
      propertyType !== iv.propertyType ||
      sourceDetail !== iv.sourceDetail ||
      cancelReason !== iv.cancelReason ||
      reviewRating !== iv.reviewRating ||
      reviewComment !== iv.reviewComment ||
      cleaningStartedAt !== iv.cleaningStartedAt ||
      cleaningFinishedAt !== iv.cleaningFinishedAt ||
      JSON.stringify(workerPay) !== JSON.stringify(iv.workerPay) ||
      JSON.stringify(selectedWorkerIds) !== JSON.stringify(iv.selectedWorkerIds);
    setIsDirty(changed);
  }, [customerName, customerPhone, customerEmail, telegramUsername, serviceSlug, areaValue, addressLine1, addressLine2, city, scheduledStart, quotedPrice, managerNotes, comment, propertyType, sourceDetail, cancelReason, reviewRating, reviewComment, cleaningStartedAt, cleaningFinishedAt, workerPay, selectedWorkerIds]);

  // Load workers & audit
  useEffect(() => {
    if (!order) return;
    getWorkers().then(setWorkers).catch(console.error);
    getAuditLogs({ entityType: "order", entityId: order.id, limit: 100 })
      .then((r) => {
        const sorted = r.data.sort((a: AuditLogEntry, b: AuditLogEntry) => a.createdAt.localeCompare(b.createdAt));
        const byMinute = new Map<string, MergedAuditLog>();
        for (const log of sorted) {
          const key = log.createdAt.slice(0, 16);
          const existing = byMinute.get(key);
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
            const label = auditActionLabels[log.action] || log.action;
            if (!existing.actionLabels.includes(label)) existing.actionLabels.push(label);
            if (log.actorName && !existing.actorNames.includes(log.actorName)) {
              existing.actorNames.push(log.actorName);
            }
          } else {
            byMinute.set(key, {
              id: log.id,
              createdAt: log.createdAt,
              actorNames: log.actorName ? [log.actorName] : [],
              actionLabels: [auditActionLabels[log.action] || log.action],
              changes: log.changes ? { ...log.changes } : {},
            });
          }
        }
        setAuditLogs(Array.from(byMinute.values()).reverse());
      }).catch(() => {});
  }, [order?.id]);

  // Refresh workers when picker is opened (in case new workers were added)
  useEffect(() => {
    if (showWorkerPicker) {
      getWorkers().then(setWorkers).catch(console.error);
    }
  }, [showWorkerPicker]);

  // Track whether user has manually changed order params (area/service/addons)
  const hasUserEditedRef = useRef(false);
  // Ref to avoid stale closure in auto-recalc effect
  const manualPriceRef = useRef(false);
  useEffect(() => { manualPriceRef.current = manualPrice; }, [manualPrice]);

  // Auto-recalculate price when area, addons, or service change (user edits only)
  useEffect(() => {
    if (!order) return;
    // Skip initial render — sync effect sets quotedPrice from order
    if (!hasUserEditedRef.current) {
      // Still set calculatedPrice for discount display
      const area = areaValue ? Number(areaValue) : 0;
      const areaTotal = calcAreaTotal(serviceSlug, area, getAreaPriceRef.current);
      const additionalTotal = calcAdditionalTotal(addons, getAddonPriceRef.current);
      const baseTotal = areaTotal + additionalTotal;
      setCalculatedPrice(calcTotalPrice(areaTotal, additionalTotal));
      return;
    }
    const area = areaValue ? Number(areaValue) : 0;
    const areaTotal = calcAreaTotal(serviceSlug, area, getAreaPriceRef.current);
    const additionalTotal = calcAdditionalTotal(addons, getAddonPriceRef.current);
    const baseTotal = areaTotal + additionalTotal;
    const total = calcTotalPrice(areaTotal, additionalTotal);
    setCalculatedPrice(total);

    if (!manualPriceRef.current) {
      // Auto mode: use formula price, no discount
      setQuotedPrice(String(total));
      setDiscountPercent(null);
      setDiscountAmount(null);
    } else if (discountPercent != null && discountPercent !== 0) {
      // Manual mode WITH discount: recalculate price from new base
      const raw = total * (1 + discountSign * Math.abs(discountPercent) / 100);
      const newPrice = Math.max(roundPrice(raw), MIN_PRICE);
      setQuotedPrice(String(newPrice));
      setDiscountAmount(newPrice - total);
    }
    // Manual mode WITHOUT discount: quotedPrice stays as-is (user entered it manually)
  }, [serviceSlug, areaValue, addons, manualPrice, discountPercent, discountSign]);

  // Sync uncontrolled price input from state (only when NOT focused)
  useEffect(() => {
    if (priceInputRef.current && !priceFocused && order) {
      const num = Number(quotedPrice || order.quotedPrice || 0);
      priceInputRef.current.value = String(quotedPrice || "");
      const displayEl = priceInputRef.current.parentElement?.querySelector(".price-display") as HTMLElement;
      if (displayEl) displayEl.textContent = num > 0 ? num.toLocaleString("ru-RU") : "";
    }
  }, [quotedPrice, priceFocused]);

  // Track whether input is focused via ref (not state, to avoid re-renders)
  const priceFocusedRef = useRef(false);
  const discountPercentRef = useRef<HTMLInputElement>(null);
  const discountAmountRef = useRef<HTMLInputElement>(null);

  // Sync discount inputs from state (only when NOT focused)
  useEffect(() => {
    if (discountPercentRef.current && document.activeElement !== discountPercentRef.current) {
      discountPercentRef.current.value = discountPercent != null ? String(Math.abs(discountPercent)) : "";
    }
  }, [discountPercent]);
  useEffect(() => {
    if (discountAmountRef.current && document.activeElement !== discountAmountRef.current) {
      discountAmountRef.current.value = discountAmount != null ? String(Math.abs(discountAmount)) : "";
    }
  }, [discountAmount]);

  // Save helpers
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});
  const clearFieldError = (field: string) => setFieldErrors((prev) => ({ ...prev, [field]: null }));

  const saveAll = async (): Promise<boolean> => {
    if (!order) return false;
    // Sync phone from input (updated on blur, but may be stale if user didn't blur)
    const currentPhone = phoneRef.current || customerPhone;
    const errors: Record<string, string | null> = {
      name: !customerName.trim() ? "Введите имя" : customerName.trim().length < 2 ? "Минимум 2 символа" : null,
      phone: currentPhone.replace(/\D/g, "").length < 10 ? "Введите корректный номер" : null,
      address: !addressLine1.trim() ? "Введите адрес" : null,
    };
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      toast("Заполните обязательные поля", "error");
      return false;
    }

    setSavingClient(true);
    try {
      const selectedAddons = Object.entries(addons)
        .filter(([, qty]) => qty > 0)
        .map(([slug, qty]) => ({ slug, qty }));
      await updateOrderFull(order.id, {
        customerName, customerPhone: formatPhone(currentPhone),
        customerEmail: customerEmail || undefined,
        telegramUsername: telegramUsername || undefined,
        serviceSlug,
        areaValue: areaValue ? Number(areaValue) : undefined,
        addons: selectedAddons,
        addressLine1: addressLine1 || undefined,
        addressLine2: addressLine2 || undefined,
        city: city || undefined,
        scheduledStart: scheduledStart ? toLocalISO(scheduledStart) : undefined,
        comment: comment || undefined,
        quotedPrice: quotedPrice ? Number(quotedPrice) : undefined,
        managerNotes: managerNotes || undefined,
        propertyType: propertyType || undefined,
        sourceDetail: sourceDetail || undefined,
        cancelReason: cancelReason || undefined,
        reviewRating: reviewRating !== null ? reviewRating : null,
        reviewComment: reviewComment || undefined,
        cleaningStartedAt: cleaningStartedAt ? toLocalISO(cleaningStartedAt) : undefined,
        cleaningFinishedAt: cleaningFinishedAt ? toLocalISO(cleaningFinishedAt) : undefined,
      });
      if (selectedWorkerIds.length > 0) {
        const wpay = selectedWorkerIds.map((wid) => {
          const pay = workerPay[wid] || { payType: "fixed", payValue: "0" };
          return { workerId: wid, payType: pay.payType, payValue: Number(pay.payValue) || 0 };
        });
        await assignWorkers(order.id, selectedWorkerIds, {
          teamBudget: order.teamBudget ? Number(order.teamBudget) : undefined,
          workerPay: wpay,
        });
      }
      onUpdated();
      lastOrderIdRef.current = null; // Allow re-sync with updated order
      setIsDirty(false);
      setFieldErrors({});
      initialValuesRef.current = {
        customerName, customerPhone, customerEmail, telegramUsername,
        serviceSlug, areaValue, addressLine1, addressLine2, city,
        scheduledStart, quotedPrice, managerNotes, comment,
        propertyType, sourceDetail, cancelReason, reviewRating, reviewComment,
        cleaningStartedAt, cleaningFinishedAt,
      };
      return true;
    } catch (err: any) {
      console.error("saveAll error:", err);
      const msg = err?.status ? `${err.status}: ${err.message}` : err?.message || "Ошибка сохранения";
      toast(msg, "error");
      return false;
    }
    finally { setSavingClient(false); }
  };

  const handleQuickAction = async () => {
    if (!order || !activeAction) return;
    setActionLoading(true);
    try {
      const payload: Record<string, unknown> = { result: activeAction };
      if (activeAction === "CALLBACK") {
        if (!callbackDate) {
          toast("Укажите дату звонка", "warning");
          setActionLoading(false);
          return;
        }
        payload.nextFollowUpAt = callbackDate;
      }
      if (actionComment.trim()) {
        payload.managerNotes = actionComment.trim();
      }
      await processOrder(order.id, payload as any);
      if (activeAction === "DECLINED") {
        toast("Отказ", "error");
      } else if (activeAction === "CALLBACK") {
        toast("Перезвонить", "warning");
      } else {
        toast("Согласен", "success");
      }
      onUpdated();
      onClose();
    } catch (err: any) {
      toast(err?.message || "Ошибка", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReset = () => {
    setConfirmAction({
      title: "Сбросить изменения?",
      message: "Все несохранённые изменения будут потеряны.",
      danger: false,
      accentLeft: true,
      confirmLabel: "Отмена",
      cancelLabel: "Сбросить",
      action: () => {
        if (!order) return;
        setCustomerName(order.customerName);
        setCustomerPhone(order.customerPhone.replace(/\D/g, "").replace(/^7/, "").slice(0, 10));
        setCustomerEmail(order.customerEmail ?? "");
        setTelegramUsername(order.telegramUsername ?? "");
        setServiceSlug(order.serviceSlug);
        setAreaValue(order.areaValue != null ? String(order.areaValue) : "");
        const addonMap: Record<string, number> = {};
        (order.addons ?? []).forEach((a) => { addonMap[a.slug] = a.qty; });
        setAddons(addonMap);
        setAddressLine1(order.addressLine1 ?? "");
        setAddressLine2(order.addressLine2 ?? "");
        setCity(order.city ?? "");
        setScheduledStart(utcToLocalInput(order.scheduledStart));
        setQuotedPrice(order.quotedPrice ?? "");
        setManagerNotes(order.managerNotes ?? "");
        setComment(order.comment ?? "");
        setPropertyType(order.propertyType ?? "");
        setSourceDetail(order.sourceDetail ?? "");
        setCancelReason(order.cancelReason ?? "");
        setReviewRating(order.reviewRating ?? null);
        setReviewComment(order.reviewComment ?? "");
        setCleaningStartedAt(utcToLocalInput(order.cleaningStartedAt));
        setCleaningFinishedAt(utcToLocalInput(order.cleaningFinishedAt));
        setSelectedWorkerIds(order.workers?.map((w) => w.id) ?? []);
        const resetPayMap: Record<string, { payType: string; payValue: string }> = {};
        (order.workers || []).forEach((w: any) => {
          resetPayMap[w.id] = { payType: w.payType || "fixed", payValue: String(w.payValue || "0") };
        });
        setWorkerPay(resetPayMap);
        setManualPrice(false);
        setIsDirty(false);
        initialValuesRef.current = {
          customerName: order.customerName,
          customerPhone: order.customerPhone.replace(/\D/g, "").replace(/^7/, "").slice(0, 10),
          customerEmail: order.customerEmail ?? "",
          telegramUsername: order.telegramUsername ?? "",
          serviceSlug: order.serviceSlug,
          areaValue: order.areaValue != null ? String(order.areaValue) : "",
          addressLine1: order.addressLine1 ?? "",
          addressLine2: order.addressLine2 ?? "",
          city: order.city ?? "",
          scheduledStart: utcToLocalInput(order.scheduledStart),
          quotedPrice: order.quotedPrice ?? "",
          managerNotes: order.managerNotes ?? "",
          comment: order.comment ?? "",
          propertyType: order.propertyType ?? "",
          sourceDetail: order.sourceDetail ?? "",
          cancelReason: order.cancelReason ?? "",
          reviewRating: order.reviewRating ?? null,
          reviewComment: order.reviewComment ?? "",
          cleaningStartedAt: utcToLocalInput(order.cleaningStartedAt),
          cleaningFinishedAt: utcToLocalInput(order.cleaningFinishedAt),
          workerPay: resetPayMap,
          selectedWorkerIds: order.workers?.map((w) => w.id) ?? [],
        };
      },
    });
  };

  const handleClose = () => {
    if (isDirty) {
      setConfirmAction({
        title: "Несохранённые изменения",
        message: "Сохранить изменения перед закрытием?",
        danger: false,
        accentLeft: true,
        confirmLabel: "Сохранить и закрыть",
        cancelLabel: "Вернуться",
        action: async () => {
          const saved = await saveAll();
          if (saved) onClose();
        },
      });
    } else {
      onClose();
    }
  };

  const handleDelete = () => {
    if (!order) return;
    setConfirmAction({
      title: "Удалить заявку?",
      message: `Заявка #${order.displayId || order.id.slice(0, 8)} будет удалена навсегда. Это действие нельзя отменить.`,
      danger: true,
      confirmLabel: "Удалить",
      cancelLabel: "Отмена",
      action: async () => {
        setDeleting(true);
        try {
          await deleteOrder(order.id);
          toast("Заявка удалена", "success");
          onUpdated();
          onClose();
        } catch (err) {
          console.error("deleteOrder error:", err);
          toast("Не удалось удалить заявку", "error");
        } finally {
          setDeleting(false);
        }
      },
    });
  };

  if (!order) return null;

  const addonOptions = Object.entries(additionalServiceNames);

  // Check if field has value (for conditional rendering in read-only mode)
  const hasValue = (v: unknown) => v != null && v !== "" && v !== 0;

  // Render read-only field
  const ro = (value: string | null | undefined, fallback = "—") => (
    <span className={readOnlyCls}>{value || fallback}</span>
  );

  return (
    <>
    <AnimatePresence>
      {order && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/30" onClick={handleClose} />

          <motion.aside
            ref={panelRef as React.RefObject<HTMLElement>}
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 z-50 h-full w-full max-w-[480px] bg-white shadow-2xl overflow-y-auto overflow-x-hidden"
            style={{ scrollBehavior: "auto" }}
          >
            <div className="p-5 space-y-3">
              {/* Sticky header: ID + buttons + quick actions */}
              <div className="sticky top-0 z-10 -mx-5 -mt-5 bg-white/95 backdrop-blur-sm pb-3 pt-4 px-5">
                {/* Header row */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <h2 className="text-base font-bold text-gray-900 tracking-tight">{order.displayId || order.id.slice(-6).toUpperCase()}</h2>
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">
                      <Clock className="h-2.5 w-2.5 mr-0.5" />
                      {formatDate(order.createdAt)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0" />
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isDirty && (
                      <button onClick={handleReset}
                        title="Сбросить изменения"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors">
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button onClick={() => {
                      scrollRestoreRef.current = panelRef.current?.scrollTop ?? 0;
                      saveAll();
                      setTimeout(() => { scrollRestoreRef.current = null; }, SCROLL_RESTORE_TIMEOUT_MS);
                    }} disabled={savingClient}
                      className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50 transition-colors shadow-sm shadow-accent/20">
                      {savingClient ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                      {savingClient ? "Сохранение..." : "Сохранить"}
                    </button>
                    <button onClick={handleDelete} disabled={deleting}
                      title="Удалить заявку"
                      className="inline-flex items-center justify-center w-7 h-7 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-50 transition-colors">
                      {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                    </button>
                    <button onClick={handleClose} className="rounded-md p-1.5 text-gray-300 hover:text-gray-500 hover:bg-gray-100 transition-colors">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Quick Actions — только для новых заявок */}
                {order.status === ORDER_STATUS.NEW && (
                <>
                <div className="flex gap-1.5">
                  <button onClick={() => setActiveAction(activeAction === "DECLINED" ? null : "DECLINED")}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-150 ${
                      activeAction === "DECLINED"
                        ? "bg-red-500 text-white shadow-sm shadow-red-500/25"
                        : "bg-red-50 text-red-500 hover:bg-red-100 hover:text-red-600"
                    }`}>
                    <XCircle className="h-3.5 w-3.5" /> Отказ
                  </button>
                  <button onClick={() => setActiveAction(activeAction === "CALLBACK" ? null : "CALLBACK")}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-150 ${
                      activeAction === "CALLBACK"
                        ? "bg-amber-500 text-white shadow-sm shadow-amber-500/25"
                        : "bg-amber-50 text-amber-600 hover:bg-amber-100 hover:text-amber-700"
                    }`}>
                    <Phone className="h-3.5 w-3.5" /> Перезвонить
                  </button>
                  <button onClick={() => setActiveAction(activeAction === "ACCEPTED" ? null : "ACCEPTED")}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-150 ${
                      activeAction === "ACCEPTED"
                        ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/25"
                        : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-700"
                    }`}>
                    <Check className="h-3.5 w-3.5" /> Согласен
                  </button>
                </div>

                {/* Inline Action Form */}
                <AnimatePresence>
                  {activeAction && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden">
                      <div className={`mt-2.5 rounded-xl p-3.5 space-y-2.5 border ${
                        activeAction === "DECLINED" ? "bg-red-50/60 border-red-100" :
                        activeAction === "CALLBACK" ? "bg-amber-50/60 border-amber-100" :
                        "bg-emerald-50/60 border-emerald-100"
                      }`}>
                        {activeAction === "DECLINED" && (
                          <p className="text-xs text-red-500 font-medium">Заказ будет отменён</p>
                        )}
                        {activeAction === "CALLBACK" && (
                          <div>
                            <label className="block text-xs text-amber-500 font-medium mb-1">Дата следующего звонка</label>
                            <CallbackDateTimePicker value={callbackDate} onChange={setCallbackDate} />
                          </div>
                        )}
                        {activeAction === "ACCEPTED" && (
                          <p className="text-xs text-emerald-600 font-medium">Заказ будет принят</p>
                        )}
                        <div>
                          <label className="block text-[11px] text-gray-500 font-medium mb-1">Комментарий</label>
                          <textarea value={actionComment} onChange={(e) => setActionComment(e.target.value)}
                            className={textareaCls} rows={2} placeholder="Необязательно..." />
                        </div>
                        <div className="flex gap-2 pt-0.5">
                          <button onClick={() => { setActiveAction(null); setActionComment(""); setCallbackDate(""); }}
                            className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                            Отмена
                          </button>
                          <button onClick={handleQuickAction} disabled={actionLoading || (activeAction === "CALLBACK" && !callbackDate)}
                            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-colors disabled:opacity-50 shadow-sm ${
                              activeAction === "DECLINED" ? "bg-red-500 hover:bg-red-600 shadow-red-500/25" :
                              activeAction === "CALLBACK" ? "bg-amber-500 hover:bg-amber-600 shadow-amber-500/25" :
                              "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/25"
                            }`}>
                            {actionLoading && <Loader2 className="h-3 w-3 animate-spin" />}
                            Подтвердить
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                </>
                )}
              </div>

              {/* Source Detail — above Info */}
              <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-20 shrink-0">Источник</span>
                  <input defaultValue={sourceDetail}
                    onBlur={(e) => { setSourceDetail(e.target.value); }}
                    className={fieldEdit + " max-w-[240px]"}
                    placeholder="Откуда узнали о нас..." />
                </div>
              </div>

              {/* Info */}
              <InfoSection
                customerName={customerName}
                customerPhone={customerPhone}
                telegramUsername={telegramUsername}
                customerEmail={customerEmail}
                fieldErrors={fieldErrors}
                onNameBlur={(v) => { setCustomerName(v); clearFieldError("name"); }}
                onPhoneChange={setCustomerPhone}
                onTelegramBlur={setTelegramUsername}
                onEmailBlur={setCustomerEmail}
                clearFieldError={clearFieldError}
                phoneRef={phoneRef}
              />

              {/* Order */}
              <Section title="Заказ" icon={<FileText className="h-3.5 w-3.5" />}>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-20 shrink-0">Тип объекта</span>
                    <select value={propertyType || ""} onChange={(e) => { setPropertyType(e.target.value); }}
                      className={fieldEditSelect + " max-w-[240px]"}>
                      <option value="">—</option>
                      <option value="Квартира">Квартира</option>
                      <option value="Дом">Дом</option>
                      <option value="Коммерция">Коммерция</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-20 shrink-0">Услуга</span>
                    <select defaultValue={serviceSlug} onChange={(e) => { setServiceSlug(e.target.value); hasUserEditedRef.current = true; }}
                      className={fieldEditSelect + " max-w-[240px]"}>
                      {Object.entries(serviceNames).map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
                    </select>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-20 shrink-0">Площадь</span>
                    <input type="number" defaultValue={areaValue} onBlur={(e) => { setAreaValue(e.target.value); hasUserEditedRef.current = true; }}
                      className={fieldEdit + " w-24"} placeholder="0" />
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-xs text-gray-400 w-20 shrink-0 mt-0.5">Доп.</span>
                    <div className="max-w-[240px] space-y-1.5">
                      {addonOptions.map(([slug, name]) => (
                        <div key={slug} className="flex items-center gap-2">
                          <label className="flex items-center gap-2 text-xs min-w-0 flex-1 text-gray-700 cursor-pointer">
                            <input type="checkbox" defaultChecked={(addons[slug] ?? 0) > 0}
                              onChange={(e) => { setAddons((prev) => ({ ...prev, [slug]: e.target.checked ? 1 : 0 })); hasUserEditedRef.current = true; }}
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
                        onBlur={(e) => { setAddressLine1(e.target.value); clearFieldError("address"); }}
                        className={fieldEdit + (fieldErrors.address ? " !ring-red-300 !focus:ring-red-400" : "")}
                        placeholder="Улица, дом, квартира" />
                    </div>
                    {fieldErrors.address && <p className="ml-20 mt-0.5 text-[11px] text-red-500">{fieldErrors.address}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-20 shrink-0">Дата</span>
                    <div className="flex-1 max-w-[240px]">
                      <DatePicker value={scheduledStart} onChange={(v) => { setScheduledStart(v); }} />
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-gray-400 w-20 shrink-0">Время</span>
                    <div className="flex-1 max-w-[240px]">
                      <TimePicker value={scheduledStart} onChange={(v) => { setScheduledStart(v); }} />
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="text-xs text-gray-400 w-20 shrink-0 mt-0.5">Коммент.</span>
                    <CommentField value={comment} onChange={setComment} />
                  </div>
                </div>
              </Section>

              {/* Pricing */}
              <div className={hasValue(order.quotedPrice) ? "" : "invisible"}>
                <Section title="Сумма" icon={<DollarSign className="h-3.5 w-3.5" />}>
                  <div className="space-y-2">
                    {/* Total price */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400">Итого</span>
                      <div className="flex items-center">
                        <div className="relative w-28">
                          <span className="price-display absolute inset-0 text-lg font-bold text-gray-900 px-2 py-0.5 text-right border border-transparent rounded-lg pointer-events-none whitespace-nowrap overflow-hidden">
                            {Number(quotedPrice || order.quotedPrice || 0).toLocaleString("ru-RU")}
                          </span>
                          <input
                            ref={priceInputRef}
                            type="text"
                            inputMode="numeric"
                            defaultValue={String(quotedPrice || "")}
                            onFocus={() => {
                              priceFocusedRef.current = true;
                              setPriceFocused(true);
                              priceInputRef.current?.select();
                            }}
                            onBlur={(e) => {
                              priceFocusedRef.current = false;
                              setPriceFocused(false);
                              const raw = e.target.value.replace(/[^\d]/g, "");
                              const num = Number(raw);
                              if (num > 0) {
                                const rounded = Math.max(roundPrice(num), MIN_PRICE);
                                setQuotedPrice(String(rounded));
                                setManualPrice(true);
                                if (calculatedPrice > 0 && rounded !== calculatedPrice) {
                                  const diff = rounded - calculatedPrice;
                                  setDiscountAmount(diff);
                                  setDiscountPercent(Math.round(diff / calculatedPrice * 100));
                                  setDiscountSign(diff > 0 ? 1 : -1);
                                } else {
                                  setDiscountAmount(null);
                                  setDiscountPercent(null);
                                }
                              } else {
                                setQuotedPrice(String(calculatedPrice || ""));
                              }
                            }}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/[^\d]/g, "");
                              if (priceInputRef.current) priceInputRef.current.value = raw;
                              const displayEl = priceInputRef.current?.parentElement?.querySelector(".price-display") as HTMLElement;
                              if (displayEl) displayEl.textContent = Number(raw || 0).toLocaleString("ru-RU");
                            }}
                            className="w-full text-right text-lg font-bold text-transparent caret-gray-900 rounded-lg border border-transparent px-2 py-0.5 outline-none focus:border-accent focus:ring-1 focus:ring-inset focus:ring-accent bg-transparent relative z-10"
                            placeholder="0"
                          />
                        </div>
                        <span className="text-lg font-bold text-gray-900 select-none -ml-0.5">₽</span>
                      </div>
                    </div>

                    {/* Discount row */}
                    <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 border border-gray-100">
                      <span className="text-[11px] text-gray-400">
                        {discountSign > 0 ? "Наценка" : "Скидка"}
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const newSign = discountSign === -1 ? 1 : -1;
                              setDiscountSign(newSign);
                              if (discountPercent != null) {
                                const val = Math.abs(discountPercent);
                                const rounded = roundPrice(calculatedPrice * (1 + newSign * val / 100));
                                const newPrice = Math.max(rounded, MIN_PRICE);
                                setDiscountAmount(newPrice - calculatedPrice);
                                setQuotedPrice(String(newPrice));
                              } else if (discountAmount != null) {
                                const val = Math.abs(discountAmount);
                                const newPrice = Math.max(roundPrice(calculatedPrice + val * newSign), MIN_PRICE);
                                setDiscountPercent(Math.round((newPrice - calculatedPrice) / calculatedPrice * 100));
                                setQuotedPrice(String(newPrice));
                              }
                            }}
                            className={`w-5 h-5 rounded text-[11px] font-bold flex items-center justify-center transition-colors ${
                              discountSign > 0
                                ? "bg-green-100 text-green-600 hover:bg-green-200"
                                : "bg-red-100 text-red-500 hover:bg-red-200"
                            }`}
                          >
                            {discountSign > 0 ? "+" : "−"}
                          </button>
                          <input ref={discountPercentRef} type="text" inputMode="numeric"
                            defaultValue={discountPercent != null ? String(Math.abs(discountPercent)) : ""}
                            onFocus={() => {
                              const raw = discountPercent != null ? String(Math.abs(discountPercent)) : "";
                              if (discountPercentRef.current) {
                                discountPercentRef.current.value = raw;
                                discountPercentRef.current.select();
                              }
                            }}
                            onBlur={(e) => {
                              const raw = e.target.value.replace(/[^\d]/g, "");
                              if (raw === "") { setDiscountPercent(null); setDiscountAmount(null); setManualPrice(false); setQuotedPrice(String(calculatedPrice)); return; }
                              const val = Number(raw);
                              setDiscountPercent(val * discountSign); setManualPrice(true);
                              const rounded = roundPrice(calculatedPrice * (1 + discountSign * val / 100));
                              const newPrice = Math.max(rounded, MIN_PRICE);
                              setDiscountAmount(newPrice - calculatedPrice);
                              setQuotedPrice(String(newPrice));
                            }}
                            onChange={(e) => { if (discountPercentRef.current) discountPercentRef.current.value = e.target.value.replace(/[^\d]/g, ""); }}
                            className="w-10 text-center text-[11px] rounded border px-1 py-0.5 bg-transparent outline-none border-gray-200 focus:border-accent"
                            placeholder="0" />
                          <span className="text-[11px] text-gray-400">%</span>
                        </div>
                        <span className="text-[11px] text-gray-300">·</span>
                        <div className="flex items-center gap-1">
                          <input ref={discountAmountRef} type="text" inputMode="numeric"
                            defaultValue={discountAmount != null ? String(Math.abs(discountAmount)) : ""}
                            onFocus={() => {
                              const raw = discountAmount != null ? String(Math.abs(discountAmount)) : "";
                              if (discountAmountRef.current) {
                                discountAmountRef.current.value = raw;
                                discountAmountRef.current.select();
                              }
                            }}
                            onBlur={(e) => {
                              const raw = e.target.value.replace(/[^\d]/g, "");
                              if (raw === "") { setDiscountAmount(null); setDiscountPercent(null); setManualPrice(false); setQuotedPrice(String(calculatedPrice)); return; }
                              const val = Number(raw);
                              setDiscountAmount(val * discountSign); setManualPrice(true);
                              const newPrice = Math.max(roundPrice(calculatedPrice + val * discountSign), MIN_PRICE);
                              setDiscountPercent(Math.round((newPrice - calculatedPrice) / calculatedPrice * 100));
                              setQuotedPrice(String(newPrice));
                            }}
                            onChange={(e) => { if (discountAmountRef.current) discountAmountRef.current.value = e.target.value.replace(/[^\d]/g, ""); }}
                            className="w-14 text-center text-[11px] rounded border px-1 py-0.5 bg-transparent outline-none border-gray-200 focus:border-accent"
                            placeholder="0" />
                          <span className="text-[11px] text-gray-400">₽</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Section>
              </div>

              {/* Workers */}
              <Section title="Исполнители" icon={<Users className="h-3.5 w-3.5" />}>
                {order.teamBudget && (
                  <div className="mb-2 text-xs text-gray-500">
                    Бюджет команды: <span className="font-medium text-gray-700">{formatPrice(order.teamBudget)}</span>
                  </div>
                )}
                {order.workers && order.workers.length > 0 ? (
                  <div className="space-y-1.5">
                    {order.workers.map((w) => {
                      const pay = workerPay[w.id] || { payType: (w as any).payType || "fixed", payValue: String((w as any).payValue || "0") };
                      return (
                        <div key={w.id} className="rounded-lg bg-white px-3 py-2 border border-gray-100">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-gray-800">{w.name}</span>
                              {w.phone && <span className="text-xs text-gray-400">{w.phone}</span>}
                            </div>
                            <button onClick={() => setSelectedWorkerIds((prev) => prev.filter((id) => id !== w.id))}
                              className="text-[10px] text-gray-400 hover:text-red-500 transition-colors">
                              Убрать
                            </button>
                          </div>
                          <div className="flex items-center gap-2 mt-1.5">
                            <select value={pay.payType}
                              onChange={(e) => {
                                const val = e.target.value;
                                setWorkerPay((prev) => ({ ...prev, [w.id]: { ...prev[w.id], payType: val } }));
                              }}
                              className="rounded border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-600 outline-none focus:border-accent">
                              <option value="fixed">Фикс (₽)</option>
                              <option value="percent">Процент (%)</option>
                            </select>
                            <input type="number" inputMode="numeric" min={0}
                              key={w.id + '-pay-' + pay.payType}
                              defaultValue={pay.payValue === "0" ? "" : pay.payValue}
                              onBlur={(e) => setWorkerPay((prev) => ({ ...prev, [w.id]: { ...prev[w.id], payValue: e.target.value || "0" } }))}
                              className="w-20 rounded border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-700 outline-none focus:border-accent text-center"
                              placeholder={pay.payType === "percent" ? "%" : "₽"} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400">Не назначен</p>
                )}
                <div className="flex justify-end mt-2.5">
                  <button onClick={(e) => {
                    const panel = (e.currentTarget.closest("aside") || e.currentTarget.closest("[class*='overflow-y-auto']")) as HTMLElement | null;
                    const scrollY = panel ? panel.scrollTop : 0;
                    if (!showWorkerPicker) setSelectedWorkerIds(order.workers?.map((w) => w.id) ?? []);
                    setShowWorkerPicker(!showWorkerPicker);
                    requestAnimationFrame(() => { if (panel) panel.scrollTop = scrollY; });
                  }}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                    <Users className="h-3 w-3" /> {showWorkerPicker ? "Закрыть" : "Назначить"}
                  </button>
                </div>
                <div
                  className="overflow-hidden transition-all duration-200 ease-in-out"
                  style={{ maxHeight: showWorkerPicker ? "320px" : "0px", opacity: showWorkerPicker ? 1 : 0, marginTop: showWorkerPicker ? "8px" : "0px" }}
                >
                      <div className="rounded-lg border border-gray-100 bg-white p-3 space-y-1.5 max-h-60 overflow-y-auto">
                        {workers.length === 0 ? (
                          <p className="text-xs text-gray-400">Нет доступных работников</p>
                        ) : workers.map((w) => {
                          const isSelected = selectedWorkerIds.includes(w.id);
                          const pay = workerPay[w.id] || { payType: "fixed", payValue: "0" };
                          return (
                            <div key={w.id} className={`rounded-lg p-1.5 ${isSelected ? "bg-accent/5" : "hover:bg-gray-50"}`}>
                              <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                                <input type="checkbox" checked={isSelected}
                                  onChange={(e) => {
                                    const panel = (e.currentTarget.closest("aside")) as HTMLElement | null;
                                    const scrollY = panel ? panel.scrollTop : 0;
                                    setSelectedWorkerIds((prev) => e.target.checked ? [...prev, w.id] : prev.filter((id) => id !== w.id));
                                    if (e.target.checked && !workerPay[w.id]) {
                                      setWorkerPay((prev) => ({ ...prev, [w.id]: { payType: "fixed", payValue: "0" } }));
                                    }
                                    requestAnimationFrame(() => { if (panel) panel.scrollTop = scrollY; });
                                  }}
                                  className="rounded border-gray-300 text-accent focus:ring-accent" />
                                <span className="flex-1">{w.name}</span>
                                {w.phone && <span className="text-[11px] text-gray-400">{w.phone}</span>}
                              </label>
                              {isSelected && (
                                <div className="flex items-center gap-2 mt-1.5 ml-6">
                                  <select value={pay.payType}
                                    onChange={(e) => setWorkerPay((prev) => ({ ...prev, [w.id]: { ...prev[w.id], payType: e.target.value } }))}
                                    className="rounded border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-600 outline-none focus:border-accent">
                                    <option value="fixed">Фикс (₽)</option>
                                    <option value="percent">Процент (%)</option>
                                  </select>
                                  <input type="number" inputMode="numeric" min={0}
                                    key={w.id + '-pay-' + pay.payType}
                                    defaultValue={pay.payValue === "0" ? "" : pay.payValue}
                                    onBlur={(e) => setWorkerPay((prev) => ({ ...prev, [w.id]: { ...prev[w.id], payValue: e.target.value || "0" } }))}
                                    className="w-20 rounded border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-700 outline-none focus:border-accent text-center"
                                    placeholder={pay.payType === "percent" ? "%" : "₽"} />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                    </div>
              </Section>

              {/* Notes */}
              <Section title="Заметки менеджера" icon={<FileText className="h-3.5 w-3.5" />}>
                <div>
                  <NotesField value={managerNotes} onChange={setManagerNotes} />
                </div>
              </Section>

              {/* Cancel Reason — editable for CANCELLED orders */}
              {order.status === ORDER_STATUS.CANCELLED && (
                <Section title="Причина отмены" icon={<XCircle className="h-3.5 w-3.5" />}>
                  <NotesField value={cancelReason} onChange={setCancelReason} />
                </Section>
              )}

              {/* Review — only for COMPLETED orders */}
              {order.status === ORDER_STATUS.COMPLETED && (
                <Section title="Отзыв клиента" icon={<Check className="h-3.5 w-3.5" />}>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-400 w-20 shrink-0">Оценка</span>
                      <select value={reviewRating ?? ""} onChange={(e) => { setReviewRating(e.target.value ? Number(e.target.value) : null); }}
                        className={fieldEditSelect + " max-w-[120px]"}>
                        <option value="">—</option>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>{"★".repeat(n)}{"☆".repeat(5 - n)}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="text-xs text-gray-400 w-20 shrink-0 mt-0.5">Отзыв</span>
                      <CommentField value={reviewComment} onChange={setReviewComment} />
                    </div>
                  </div>
                </Section>
              )}

              {/* Cleaning Details — for IN_PROGRESS or COMPLETED */}
              {(order.status === ORDER_STATUS.IN_PROGRESS || order.status === ORDER_STATUS.COMPLETED) && (
                <Section title="Детали уборки" icon={<Clock className="h-3.5 w-3.5" />}>
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-400 w-20 shrink-0">Начало</span>
                      <input type="datetime-local" value={cleaningStartedAt}
                        onChange={(e) => { setCleaningStartedAt(e.target.value); }}
                        className={fieldEdit + " max-w-[220px]"} />
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-400 w-20 shrink-0">Конец</span>
                      <input type="datetime-local" value={cleaningFinishedAt}
                        onChange={(e) => { setCleaningFinishedAt(e.target.value); }}
                        className={fieldEdit + " max-w-[220px]"} />
                    </div>
                  </div>
                </Section>
              )}

              {/* History */}
              <div className="rounded-xl border border-gray-100">
                <button onClick={() => setShowHistory(!showHistory)}
                  className="flex items-center justify-between w-full text-left px-4 py-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> История
                    {auditLogs.length > 0 && (
                      <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500">{auditLogs.length}</span>
                    )}
                  </span>
                  <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${showHistory ? "rotate-180" : ""}`} />
                </button>
                <AnimatePresence>
                  {showHistory && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }} className="overflow-hidden">
                      <div className="px-4 pb-4 space-y-1.5">
                        {auditLogs.length === 0 ? (
                          <p className="text-xs text-gray-400">Нет записей</p>
                        ) : auditLogs.map((log) => (
                          <div key={log.id} className="rounded-lg bg-gray-50 px-3 py-2">
                            <div className="flex items-center justify-between">
                              <div className="flex flex-wrap gap-1">
                                {log.actionLabels.map((label, i) => (
                                  <span key={i} className="text-[11px] font-medium text-gray-600">{label}</span>
                                ))}
                              </div>
                              <span className="text-[10px] text-gray-400">{formatDate(log.createdAt)}</span>
                            </div>
                            {log.actorNames.length > 0 && (
                              <p className="text-[11px] text-gray-500 mt-0.5">
                                {log.actorNames.length === 1
                                  ? log.actorNames[0]
                                  : `${log.actorNames[0]} (${log.actorNames.length})`}
                              </p>
                            )}
                            {log.changes && (
                              <div className="mt-1 text-[11px] text-gray-500 space-y-0.5">
                                {Object.entries(log.changes).map(([field, diff]) => (
                                  <div key={field}>
                                    <span className="font-medium">{FIELD_LABELS[field] || field}:</span>{" "}
                                    <span className="text-red-400">{resolveValue(field, diff.before)}</span>
                                    {" → "}
                                    <span className="text-green-600">{resolveValue(field, diff.after)}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
    <ConfirmDialog
      open={!!confirmAction}
      title={confirmAction?.title ?? ""}
      message={confirmAction?.message ?? ""}
      danger={confirmAction?.danger}
      accentLeft={confirmAction?.accentLeft}
      confirmLabel={confirmAction?.confirmLabel}
      cancelLabel={confirmAction?.cancelLabel}
      extraLabel={confirmAction?.extraLabel}
      onConfirm={async () => { await confirmAction?.action(); setConfirmAction(null); }}
      onCancel={() => setConfirmAction(null)}
      onExtra={confirmAction?.onExtra ? () => { confirmAction.onExtra!(); setConfirmAction(null); } : undefined}
    />
    </>
  );
}
