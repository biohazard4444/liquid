"use client";

import { useState, useMemo, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";

function TelegramInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isEmpty = !value;
  const [touched, setTouched] = useState(false);
  const isTooShort = touched && value.length > 0 && value.length < 3;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === "Backspace" || e.key === "Delete") && (inputRef.current?.selectionStart || 0) <= 1) {
      e.preventDefault();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/^@/, "").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 32);
    onChange(raw);
    requestAnimationFrame(() => {
      const pos = raw.length + 1;
      inputRef.current?.setSelectionRange(pos, pos);
    });
  };

  const handleFocus = () => {
    requestAnimationFrame(() => {
      const pos = (value || "").length + 1;
      inputRef.current?.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="relative">
      {/* Gray placeholder overlay - only when empty */}
      {isEmpty && (
        <span className="absolute inset-0 flex items-center pointer-events-none text-sm font-normal px-3 sm:px-4" aria-hidden="true">
          <span style={{ color: TEXT_PRIMARY }}>@</span>
          <span style={{ color: TEXT_PLACEHOLDER }}>{placeholder || "username"}</span>
        </span>
      )}
      <input
        ref={inputRef}
        type="text"
        name="telegram"
        autoComplete="username"
        value={"@" + (value || "")}
        onFocus={handleFocus}
        onBlur={() => setTouched(true)}
        onKeyDown={handleKeyDown}
        onChange={handleChange}
        className={`${className} ${isEmpty ? "text-transparent" : ""} font-normal ${isTooShort ? "!border-amber-400 focus:!border-amber-500" : ""}`}
      />
      {isTooShort && <p className="mt-1 text-xs text-amber-500">Минимум 3 символа</p>}
    </div>
  );
}

function PhoneInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const digits = (value || "").replace(/\D/g, "").slice(0, 10);

  // Build formatted display (only real entered digits + formatting)
  const format = (d: string) => {
    let r = "+7";
    if (d.length > 0) r += " (" + d.slice(0, 3);
    else r += " ";
    if (d.length >= 3) r += ") ";
    if (d.length > 3) r += d.slice(3, 6);
    if (d.length >= 6) r += "-" + d.slice(6, 8);
    if (d.length >= 8) r += "-" + d.slice(8, 10);
    return r;
  };

  // Gray hint: example number for empty positions
  const example = "9491112233";
  const grayHint = (d: string) => {
    const ex = example.slice(d.length);
    let gray = "";
    // Add "(" if no digits entered yet
    if (d.length === 0) gray += "(";
    if (d.length < 3) gray += ex.slice(0, 3 - d.length) + ") ";
    if (d.length < 6) gray += ex.slice(Math.max(0, 3 - d.length), Math.max(0, 6 - d.length)) + "-";
    if (d.length < 8) gray += ex.slice(Math.max(0, 6 - d.length), Math.max(0, 8 - d.length)) + "-";
    if (d.length < 10) gray += ex.slice(Math.max(0, 8 - d.length), Math.max(0, 10 - d.length));
    return gray;
  };

  const getCursorPos = (dLen: number): number => {
    if (dLen === 0) return 4;
    if (dLen <= 3) return 4 + dLen;
    if (dLen <= 6) return 9 + (dLen - 3);
    if (dLen <= 8) return 13 + (dLen - 6);
    if (dLen <= 10) return 16 + (dLen - 8);
    return 18;
  };

  const setCursor = (dLen: number) => {
    requestAnimationFrame(() => inputRef.current?.setSelectionRange(getCursorPos(dLen), getCursorPos(dLen)));
  };

  const handleFocus = () => setCursor(digits.length);
  const handleClick = () => setCursor(digits.length);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === "Backspace" || e.key === "Delete") && (inputRef.current?.selectionStart || 0) <= 4) {
      e.preventDefault();
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      if (digits.length === 0) return;
      onChange(digits.slice(0, -1));
      setCursor(digits.length - 1);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/\D/g, "");
    // Strip the +7 country code prefix — it's always in the formatted value
    if (raw.startsWith("7")) raw = raw.slice(1);
    raw = raw.slice(0, 10);
    if (raw === digits) return;
    onChange(raw);
    setCursor(raw.length);
  };

  const filled = format(digits);
  const gray = grayHint(digits);

  return (
    <div className="relative">
      {/* Colored overlay */}
      <span className="absolute inset-0 flex items-center pointer-events-none text-sm px-3 sm:px-4 whitespace-pre" aria-hidden="true">
        <span style={{ color: TEXT_PRIMARY }}>{filled}</span>
        <span style={{ color: TEXT_PLACEHOLDER }}>{gray}</span>
      </span>
      {/* Hidden input for interaction */}
      <input
        ref={inputRef}
        type="tel"
        autoComplete="tel"
        value={filled + (digits.length < 10 ? " " : "")}
        placeholder={placeholder}
        onFocus={handleFocus}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onChange={handleChange}
        className={`${className} text-transparent caret-black`}
      />
    </div>
  );
}
import { ArrowLeft, ArrowRight, User, PhoneCall, MapPin, MessageSquare, Mail, MessageCircle, Check, Calendar, House, Hotel, Briefcase } from "lucide-react";
import { TelegramIcon } from "@/components/ui/TelegramIcon";
import { StepperInput } from "@/components/ui/StepperInput";
import { calcAreaTotal, calcAdditionalTotal, calcTotalPrice, toggleAdditionalSlug, updateAdditionalQtySlug } from "@/lib/calculator-utils";
import { createOrder, saveCustomerData, loadCustomerData } from "@/lib/api/services";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ClientSlotPicker } from "@/components/ui/ClientSlotPicker";
import { SmartCaptcha } from "@/components/ui/SmartCaptcha";
import { areaServices, additionalServices, addonIcons, areaServiceIcons, serviceNames, additionalServiceNames, MIN_PRICE } from "@/constants/calculator-data";
import { useServicesContext } from "@/components/layout/ServicesProvider";
import { PHONE_RAW, PHONE_DISPLAY, PHONE_2_RAW, PHONE_2_DISPLAY, SUPPORT_BOT_URL, CHANNEL_URL, telegramUrl } from "@/constants/contacts";
import { TEXT_PRIMARY, TEXT_PLACEHOLDER } from "@/constants/colors";
import { validatePromoCode } from "@/lib/api/admin-promocodes";

// ─── Phone mask ─────────────────────────────────────────────────────────────

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  const d = digits.startsWith("7") ? digits.slice(1) : digits;
  let result = "+7";
  if (d.length > 0) result += " (" + d.slice(0, 3);
  if (d.length >= 3) result += ") ";
  if (d.length > 3) result += d.slice(3, 6);
  if (d.length >= 6) result += "-";
  if (d.length > 6) result += d.slice(6, 8);
  if (d.length >= 8) result += "-";
  if (d.length > 8) result += d.slice(8, 10);
  return result;
}

function getDigitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

// ─── Validation ─────────────────────────────────────────────────────────────

function validateName(v: string): string | null {
  if (!v.trim()) return "Введите имя";
  if (v.trim().length < 2) return "Минимум 2 символа";
  return null;
}

function validatePhone(v: string): string | null {
  const digits = getDigitsOnly(v);
  if (digits.length < 10) return "Введите корректный номер";
  return null;
}

function validateAddress(v: string): string | null {
  if (!v.trim()) return "Введите адрес";
  return null;
}

// ─── Input component ────────────────────────────────────────────────────────

function FormField({
  label,
  icon: Icon,
  required,
  error,
  children,
  className,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  required?: boolean;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1.5 flex items-center gap-1.5 pl-2 text-xs uppercase text-ink-faint">
        <Icon className="h-3 w-3" />
        {label}
        {required && <span className="text-accent">*</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { getAreaPrice, getAddonPrice } = useServicesContext();

  // ── Calculator state (pre-filled from URL if available) ──────────────
  const [propertyType, setPropertyType] = useState(() => searchParams.get("propertyType") || "Квартира");
  const [area, setArea] = useState(() => Number(searchParams.get("area") || 65));
  const [serviceSlug, setServiceSlug] = useState(() => searchParams.get("service") || "standard-cleaning");
  const [selectedAdditional, setSelectedAdditional] = useState<Record<string, number>>(() => {
    const raw = searchParams.get("addons") || "";
    if (!raw) return {};
    const result: Record<string, number> = {};
    raw.split(",").forEach((pair) => {
      const [slug, qty] = pair.split(":");
      if (slug) result[slug] = Number(qty) || 1;
    });
    return result;
  });
  // UTM params
  const utmSource = searchParams.get("utm_source") || undefined;
  const utmCampaign = searchParams.get("utm_campaign") || undefined;
  const utmMedium = searchParams.get("utm_medium") || undefined;
  const referralCode = searchParams.get("ref") || undefined;
  const promoCodeParam = searchParams.get("promo") || undefined;

  // ── Form state ──────────────────────────────────────────────────────
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [telegramUsername, setTelegramUsername] = useState("");
  const [address, setAddress] = useState(searchParams.get("address") || "");
  const [comment, setComment] = useState("");
  const [scheduledDateTime, setScheduledDateTime] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(11, 0, 0, 0);
    const y = tomorrow.getFullYear();
    const m = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const d = String(tomorrow.getDate()).padStart(2, "0");
    const hh = String(tomorrow.getHours()).padStart(2, "0");
    const mm = String(tomorrow.getMinutes()).padStart(2, "0");
    return `${y}-${m}-${d}T${hh}:${mm}`;
  });
  const [consent, setConsent] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("liquid_captcha_token");
    }
    return null;
  });
  const [submitting, setSubmitting] = useState(false);
  const [showAutofillChoice, setShowAutofillChoice] = useState(false);
  const [savedPreview, setSavedPreview] = useState<{ name?: string; phone?: string; address?: string } | null>(null);
  const [pendingSavedData, setPendingSavedData] = useState<ReturnType<typeof loadCustomerData>>(null);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const clearError = (field: string) => setErrors((prev) => ({ ...prev, [field]: null }));

  // ── Promo code state ──────────────────────────────────────────────────
  const [promoInput, setPromoInput] = useState(promoCodeParam || "");
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoApplied, setPromoApplied] = useState(false);

  // ── Calculator logic (must be before handleApplyPromo) ────────────────
  const selectedService = areaServices.find((s) => s.slug === serviceSlug);

  const areaTotal = useMemo(() => calcAreaTotal(serviceSlug, area, getAreaPrice), [serviceSlug, area, getAreaPrice]);
  const additionalTotal = useMemo(() => calcAdditionalTotal(selectedAdditional, getAddonPrice), [selectedAdditional, getAddonPrice]);
  const baseTotalPrice = useMemo(() => calcTotalPrice(areaTotal, additionalTotal), [areaTotal, additionalTotal]);
  const finalPrice = useMemo(() => {
    const discounted = baseTotalPrice - promoDiscount;
    return Math.max(discounted, MIN_PRICE);
  }, [baseTotalPrice, promoDiscount]);

  const handleApplyPromo = useCallback(async () => {
    const code = promoInput.trim();
    if (!code) return;
    setPromoLoading(true);
    setPromoError(null);
    try {
      const res = await validatePromoCode(code);
      if (res.valid) {
        const discount = res.discountType === "percent"
          ? Math.round(baseTotalPrice * Number(res.discountValue) / 100)
          : Number(res.discountValue);
        setPromoDiscount(discount);
        setPromoApplied(true);
      }
    } catch (err: any) {
      setPromoError(err.message || "Промокод недействителен");
      setPromoDiscount(0);
      setPromoApplied(false);
    } finally {
      setPromoLoading(false);
    }
  }, [promoInput, baseTotalPrice]);

  const handleRemovePromo = useCallback(() => {
    setPromoInput("");
    setPromoDiscount(0);
    setPromoError(null);
    setPromoApplied(false);
  }, []);

  // Auto-apply promo from URL
  useEffect(() => {
    if (promoCodeParam && !promoApplied) {
      handleApplyPromo();
    }
  }, [promoCodeParam, promoApplied, handleApplyPromo]);

  // ── Autofill choice handlers ─────────────────────────────────────────
  const acceptSavedData = () => {
    if (pendingSavedData) {
      setName(pendingSavedData.name || "");
      if (pendingSavedData.phone) {
        const digits = pendingSavedData.phone.replace(/\D/g, "");
        setPhone(digits.startsWith("7") ? digits.slice(1) : digits);
      }
      setEmail(pendingSavedData.email || "");
      if (!searchParams.get("address")) {
        setAddress(pendingSavedData.address || "");
      }
      setComment(pendingSavedData.comment || "");
      setTelegramUsername(pendingSavedData.telegramUsername || "");
    }
    setShowAutofillChoice(false);
  };

  const rejectSavedData = () => {
    setName("");
    setPhone("");
    setEmail("");
    setTelegramUsername("");
    setAddress(searchParams.get("address") || "");
    setComment("");
    setShowAutofillChoice(false);
  };

  const [areaInput, setAreaInput] = useState(String(area));
  const [areaEditing, setAreaEditing] = useState(false);

  useEffect(() => { setAreaInput(String(area)); }, [area]);

  // Load saved customer data from localStorage on client side
  useEffect(() => {
    const saved = loadCustomerData();
    if (saved?.name || saved?.phone) {
      setPendingSavedData(saved);
      setSavedPreview({ name: saved.name, phone: saved.phone, address: saved.address });
      setShowAutofillChoice(true);
    }
  }, []);

  const commitArea = () => {
    const val = parseInt(areaInput, 10);
    if (!isNaN(val)) {
      setArea(Math.min(250, Math.max(29, val)));
    } else {
      setAreaInput(String(area));
    }
    setAreaEditing(false);
  };

  const toggleAdditional = useCallback((slug: string) => {
    setSelectedAdditional((prev) => toggleAdditionalSlug(prev, slug));
  }, []);

  const updateAdditionalQty = useCallback((slug: string, qty: number) => {
    setSelectedAdditional((prev) => updateAdditionalQtySlug(prev, slug, qty));
  }, []);

  // ── Submit ──────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const scheduledError = !scheduledDateTime ? "Выберите дату и время" : null;
    const newErrors: Record<string, string | null> = {
      name: validateName(name),
      phone: validatePhone(phone),
      address: validateAddress(address),
      scheduled: scheduledError,
      propertyType: !propertyType ? "Выберите тип помещения" : null,
      consent: consent ? null : "Необходимо согласие на обработку данных",
    };
    setErrors(newErrors);
    return !Object.values(newErrors).some(Boolean);
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setSubmitting(true);
    setErrors({});
    try {
      const scheduledStart = scheduledDateTime;

      const addonsPayload = Object.entries(selectedAdditional)
        .filter(([, qty]) => qty > 0)
        .map(([slug, qty]) => ({ slug, qty }));

      const result = await createOrder({
        serviceSlug,
        propertyType: propertyType || undefined,
        customerName: name.trim(),
        customerPhone: formatPhone(phone),
        customerEmail: email.trim() || undefined,
        telegramUsername: telegramUsername.trim().replace(/^@/, "").length >= 3 ? telegramUsername.trim().replace(/^@/, "") : undefined,
        addressLine1: address.trim(),
        scheduledStart,
        timezone: process.env.NEXT_PUBLIC_TIMEZONE || "Europe/Moscow",
        areaValue: area,
        areaUnit: "m²",
        callbackPreference: "ASAP",
        quotedPrice: finalPrice,
        addons: addonsPayload.length > 0 ? addonsPayload : undefined,
        comment: comment.trim() || undefined,
        utmSource,
        utmCampaign,
        utmMedium,
        promoCode: promoInput || undefined,
        captchaToken: captchaToken || undefined,
      });

      if (result?.id) {
        saveCustomerData({
          name: name.trim(),
          phone: formatPhone(phone),
          email: email.trim(),
          address: address.trim(),
          comment: comment.trim(),
          telegramUsername: telegramUsername.trim(),
        });
        router.push(`/order/${result.id}`);
      } else {
        setErrors({ submit: "Заказ создан, но не удалось перейти к статусу." });
      }
    } catch (err) {
      console.error("Failed to create order:", err);
      let msg = "Не удалось создать заявку";
      if (err instanceof Error) msg = err.message;
      if (msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
        msg = "Сервер недоступен. Проверьте подключение к интернету";
      } else if (msg.includes("400")) {
        msg = "Неверные данные. Проверьте форму";
      } else if (msg.includes("429")) {
        msg = "Слишком много запросов. Подождите минуту";
      } else if (msg.includes("500")) {
        msg = "Ошибка сервера. Попробуйте позже";
      }
      setErrors({ submit: `${msg}. Попробуйте снова.` });
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (hasError: boolean) =>
    `w-full border-b border-gray-200 bg-transparent px-3 py-3 pl-3 text-sm transition-all duration-300 focus:outline-none sm:rounded-xl sm:border sm:bg-white sm:px-4 sm:pl-4 ${
      hasError
        ? "border-red-400 focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(239,68,68,0.1)]"
        : "focus:border-accent sm:border-muted sm:focus:shadow-[0_0_0_3px_rgba(111,182,237,0.08)]"
    }`;

  return (
    <>
      <Header />
      <main className="min-h-screen bg-surface pt-24 sm:pt-32 pb-8 sm:pb-16">
        <div className="mx-auto max-w-content px-4 sm:px-6 md:px-10">
          {/* Back link */}
          <motion.button
            onClick={() => router.push('/')}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="mb-8 inline-flex items-center gap-2 text-sm text-ink-light transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Назад
          </motion.button>

          <h1 className="mb-1 sm:mb-2 text-[1.375rem] font-light text-ink sm:text-[1.75rem] md:text-[2.5rem]">Оформление заказа</h1>
          <p className="mb-6 sm:mb-8 text-sm sm:text-body text-ink-light">Рассчитайте стоимость и оставьте заявку</p>

          <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[3fr_2fr] lg:items-stretch lg:gap-8">
            {/* BLOCK-07: Калькулятор — площадь + тип уборки */}
            {/* ── Left: Calculator ──────────────────────────────────── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="h-full"
            >
              <div className="h-full rounded-2xl border-0 sm:bg-white/50 p-4 backdrop-blur-md sm:p-6 md:p-8 lg:flex lg:flex-col">

                {/* Property type selector */}
                <div className="mb-6 sm:mb-8">
                  <label className="mb-6 sm:mb-8 block text-xs uppercase text-ink-faint sm:text-caption">
                    Помещение <span className="text-accent">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {[
                      { value: "Квартира", label: "Квартира", Icon: Hotel },
                      { value: "Дом", label: "Дом", Icon: House },
                      { value: "Коммерция", label: "Коммерция", Icon: Briefcase },
                    ].map((opt) => {
                      const isActive = propertyType === opt.value;
                      return (
                        <motion.button
                          key={opt.value}
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => { setPropertyType(opt.value); if (errors.propertyType) setErrors((prev) => ({ ...prev, propertyType: null })); }}
                          className={`group relative flex flex-col items-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl border px-2 py-2.5 sm:px-3 sm:py-4 text-center transition-all duration-300 ${
                            isActive
                              ? "border-accent bg-accent-light shadow-[0_4px_20px_rgba(111,182,237,0.12)]"
                              : "border-muted bg-white hover:border-gray-300"
                          }`}
                        >
                          <motion.div
                            initial={false}
                            animate={isActive ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                            className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent"
                          >
                            <Check className="h-3 w-3 text-white" strokeWidth={3} />
                          </motion.div>
                          <div className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-300 ${
                            isActive ? "bg-accent/10 text-accent" : "bg-gray-100 text-ink-faint group-hover:bg-accent/10 group-hover:text-accent"
                          }`}>
                            <opt.Icon className="h-5 w-5" />
                          </div>
                          <span className={`text-[10px] sm:text-xs font-medium transition-colors duration-300 ${
                            isActive ? "text-accent" : "text-ink"
                          }`}>
                            {opt.label}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                  {errors.propertyType && <p className="mt-1.5 text-xs text-red-500">{errors.propertyType}</p>}
                </div>

                {/* Area slider */}
                <div className="flex flex-col gap-2 sm:gap-3">
                  <label className="text-xs uppercase text-ink-faint sm:text-caption">Площадь (м²)</label>
                  <div className="touch-target flex items-center gap-4">
                    <input
                      type="range"
                      min={29}
                      max={250}
                      step={1}
                      value={area}
                      onChange={(e) => setArea(Number(e.target.value))}
                      className="flex-1 cursor-pointer"
                    />
                    {areaEditing ? (
                      <span className="inline-flex min-w-[8rem] items-baseline px-2 py-1 text-right">
                        <input
                          type="number"
                          min={29}
                          max={250}
                          autoFocus
                          value={areaInput}
                          onChange={(e) => setAreaInput(e.target.value)}
                          onBlur={commitArea}
                          onKeyDown={(e) => { if (e.key === "Enter") commitArea(); }}
                          className="w-0 min-w-0 flex-1 border-0 border-b border-accent bg-transparent text-right text-body font-medium text-ink outline-none"
                        />
                        <span className="text-body font-medium text-ink"> м²</span>
                      </span>
                    ) : (
                      <span
                        role="textbox"
                        tabIndex={0}
                        onClick={() => { setAreaEditing(true); setAreaInput(String(area)); }}
                        onKeyDown={(e) => { if (e.key === "Enter") { setAreaEditing(true); setAreaInput(String(area)); } }}
                        className="min-w-[8rem] cursor-text px-2 py-1 text-right text-body font-medium text-ink select-all"
                      >
                        {area} м²
                      </span>
                    )}
                  </div>
                  {area >= 250 && (
                    <p className="text-sm text-ink-light">
                      Площадь больше 250 м²?{" "}
                      <a href={`tel:${PHONE_2_RAW}`} className="text-accent underline">{PHONE_2_DISPLAY}</a>{" "}
                      — рассчитаем индивидуально
                    </p>
                  )}
                </div>

                {/* Type selector — 3 columns on all screens */}
                <div className="mt-4 sm:mt-6">
                  <label className="mb-2 sm:mb-3 block text-xs uppercase text-ink-faint sm:text-caption">Тип уборки</label>
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {areaServices.map((s) => {
                      const isActive = serviceSlug === s.slug;
                      const Icon = areaServiceIcons[s.slug];
                      return (
                        <motion.button
                          key={s.slug}
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setServiceSlug(s.slug)}
                          className={`group relative flex flex-col items-center gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl border px-2 py-2.5 sm:px-3 sm:py-4 text-center transition-all duration-300 ${
                            isActive
                              ? "border-accent bg-accent-light shadow-[0_4px_20px_rgba(111,182,237,0.12)]"
                              : "border-muted bg-white hover:border-gray-300"
                          }`}
                        >
                          <motion.div
                            initial={false}
                            animate={isActive ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                            transition={{ type: "spring", stiffness: 500, damping: 30 }}
                            className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent"
                          >
                            <Check className="h-3 w-3 text-white" strokeWidth={3} />
                          </motion.div>
                          <div className={`flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-300 ${
                            isActive ? "bg-accent/10 text-accent" : "bg-gray-100 text-ink-faint group-hover:bg-accent/10 group-hover:text-accent"
                          }`}>
                            {Icon && <Icon className="h-5 w-5" />}
                          </div>
                          <span className="text-[10px] sm:text-xs font-medium leading-tight text-ink line-clamp-2">
                            {s.title.replace(" (м²)", "")}
                          </span>
                          <span className={`text-[10px] sm:text-xs font-medium transition-colors duration-300 ${
                            isActive ? "text-accent" : "text-ink-faint"
                          }`}>
                            {getAreaPrice(s.slug)} ₽/м²
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* BLOCK-08: Доп. услуги — сетка карточек */}
                {/* Additional services */}
                <div className="mt-6 sm:mt-8">
                  <p className="mb-2 sm:mb-3 text-xs uppercase text-ink-faint sm:text-caption">
                    Дополнительные услуги
                  </p>

                    <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-2 sm:pt-4 pb-4 lg:grid-cols-3 items-stretch">
                      {additionalServices.map((svc, i) => {
                        const isSelected = !!selectedAdditional[svc.slug];
                        const qty = selectedAdditional[svc.slug] || 1;
                        return (
                          <motion.div
                            key={svc.slug}
                            whileTap={{ scale: 0.95 }}
                            className="h-full"
                          >
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => toggleAdditional(svc.slug)}
                              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleAdditional(svc.slug); } }}
                              className={`group relative flex h-full min-h-[100px] sm:min-h-[210px] w-full flex-col items-center justify-between gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl border px-2 py-2.5 sm:px-3 sm:py-4 text-center transition-all duration-300 ${
                                isSelected
                                  ? "border-accent bg-accent-light shadow-[0_4px_20px_rgba(111,182,237,0.12)]"
                                  : "border-muted bg-white hover:border-gray-300"
                              }`}
                            >
                              <motion.div
                                initial={false}
                                animate={isSelected ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
                                transition={{ type: "spring", stiffness: 500, damping: 30 }}
                                className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent"
                              >
                                <Check className="h-3 w-3 text-white" strokeWidth={3} />
                              </motion.div>
                              <div className={`flex h-8 w-8 sm:h-12 sm:w-12 items-center justify-center rounded-lg sm:rounded-xl transition-all duration-300 ${
                                isSelected ? "bg-accent/10 text-accent" : "bg-gray-100 text-ink-faint"
                              }`}>
                                {addonIcons[svc.slug] && (() => {
                                  const Icon = addonIcons[svc.slug];
                                  return <Icon className="h-4 w-4 sm:h-6 sm:w-6" />;
                                })()}
                              </div>
                              <span className="text-[10px] sm:text-xs font-medium leading-tight text-ink min-h-[1.5rem] sm:min-h-[2rem] flex items-center justify-center">
                                {svc.title.replace(/ \(м²\)| \(шт\)/, "")}
                              </span>
                              <span className={`text-xs font-medium transition-colors duration-300 ${
                                isSelected ? "text-accent" : "text-ink-faint"
                              }`}>
                                {getAddonPrice(svc.slug).toLocaleString("ru-RU")} ₽
                                {svc.unit === "m2" ? "/м²" : svc.unit === "unit" ? "/шт" : ""}
                              </span>
                              <div className="flex h-6 items-center justify-center" onClick={(e) => e.stopPropagation()}>
                                {isSelected ? (
                                  <div className="flex items-center gap-1">
                                    <button type="button" onClick={() => updateAdditionalQty(svc.slug, qty - 1)}
                                      className="flex items-center justify-center h-6 text-ink/30 hover:text-accent transition-colors text-xl leading-none px-2 sm:px-0 self-center">
                                      −
                                    </button>
                                    <StepperInput value={qty} max={svc.maxQty ?? 999} onChange={(v) => updateAdditionalQty(svc.slug, v)} />
                                    <button type="button" onClick={() => updateAdditionalQty(svc.slug, qty + 1)}
                                      className="flex items-center justify-center h-6 text-ink/30 hover:text-accent transition-colors text-xl leading-none px-2 sm:px-0 self-center">
                                      +
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[13px] text-ink-faint">Выбрать</span>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                </div>

                {/* Promo code + Итого */}
                <div className="pt-4 lg:mt-auto">
                  {promoApplied ? (
                    <div className="mb-3 flex items-center justify-between rounded-lg border border-green-200 bg-green-50 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-green-700">Промокод {promoInput.toUpperCase()}</span>
                        <span className="text-xs text-green-600">−{promoDiscount.toLocaleString("ru-RU")} ₽</span>
                      </div>
                      <button onClick={handleRemovePromo} className="text-[10px] text-green-600 underline hover:text-green-800">Убрать</button>
                    </div>
                  ) : (
                    <div className="mb-3 flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                        onKeyDown={(e) => e.key === "Enter" && handleApplyPromo()}
                        placeholder="Промокод"
                        maxLength={30}
                        className="flex-1 rounded-lg border border-muted bg-white px-3 py-2 text-xs uppercase outline-none transition-all focus:border-accent"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        disabled={!promoInput.trim() || promoLoading}
                        className="rounded-lg bg-accent px-3 py-2 text-xs font-medium text-white transition-all hover:bg-accent-hover disabled:opacity-40"
                      >
                        {promoLoading ? "..." : "OK"}
                      </button>
                    </div>
                  )}
                  {promoError && <p className="mb-2 text-[10px] text-red-500">{promoError}</p>}
                  <div className="mt-3 flex items-center justify-between border-t border-muted/30 pt-3">
                    <span className="text-xs sm:text-caption uppercase tracking-widest text-ink-faint">Итого</span>
                    <div className="text-right">
                      {promoDiscount > 0 && (
                        <span className="mr-2 text-sm text-gray-400 line-through">{baseTotalPrice.toLocaleString("ru-RU")} ₽</span>
                      )}
                      <span className="text-price text-ink">
                        {finalPrice.toLocaleString("ru-RU")} ₽
                      </span>
                    </div>
                  </div>
                  {promoDiscount > 0 && baseTotalPrice - promoDiscount < MIN_PRICE && (
                    <p className="mt-1.5 text-[10px] text-amber-600">
                      Минимальная стоимость заказа — {MIN_PRICE.toLocaleString("ru-RU")} ₽
                    </p>
                  )}
                </div>

              </div>
            </motion.div>

            {/* BLOCK-10: Форма "Ваши данные" */}
            {/* ── Right: Form ──────────────────────────────────────── */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="h-full"
            >
              <div className="h-full flex flex-col rounded-2xl bg-white/50 p-4 backdrop-blur-md sm:p-6 md:p-8">
                <h2 className="mb-2 text-h3 text-ink">Ваши данные</h2>
                <p className="mb-6 text-sm text-ink-light">Заполните данные для связи</p>

                {showAutofillChoice && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-4 rounded-2xl border border-accent/20 bg-accent/5 p-4 sm:p-5"
                  >
                    <div className="mb-2">
                      <p className="text-sm font-medium text-ink">
                        У вас есть сохранённые данные
                      </p>
                    </div>
                    <p className="mb-4 text-xs leading-relaxed text-ink-light">
                      {savedPreview?.name && <span>{savedPreview.name}</span>}
                      {savedPreview?.phone && <span>, {savedPreview.phone}</span>}
                      {savedPreview?.address && <span>, {savedPreview.address}</span>}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={acceptSavedData}
                        className="rounded-xl bg-accent px-5 py-2.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-accent/90 hover:shadow active:scale-[0.97]"
                      >
                        Использовать
                      </button>
                      <button
                        type="button"
                        onClick={rejectSavedData}
                        className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-xs font-medium text-ink transition-all hover:bg-gray-50 hover:shadow-sm active:scale-[0.97]"
                      >
                        Ввести заново
                      </button>
                    </div>
                  </motion.div>
                )}

                <form noValidate onSubmit={(e) => e.preventDefault()} className="flex flex-1 flex-col gap-4">
                  <FormField label="ФИО" icon={User} required error={errors.name}>
                    <input type="text" value={name} onChange={(e) => { const v = e.target.value.replace(/[0-9]/g, ""); setName(v); if (v) clearError("name"); }} maxLength={120} autoComplete="name" placeholder="Сергей Сергеев" className={inputClass(!!errors.name)} />
                  </FormField>

                  <FormField label="Телефон" icon={PhoneCall} required error={errors.phone}>
                    <PhoneInput
                      value={phone}
                      onChange={(v) => { setPhone(v); if (v) clearError("phone"); }}
                      placeholder="+7 949 676 76 76"
                      className={inputClass(!!errors.phone)}
                    />
                  </FormField>

                  <FormField label="Telegram" icon={TelegramIcon}>
                    <TelegramInput value={telegramUsername} onChange={setTelegramUsername} placeholder="username" className={inputClass(false)} />
                  </FormField>

                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 pl-2 text-xs uppercase text-ink-faint">
                      <Calendar className="h-3 w-3" />
                      Дата и время уборки
                      <span className="text-accent">*</span>
                    </label>
                    <ClientSlotPicker
                      value={scheduledDateTime}
                      onChange={(v) => { setScheduledDateTime(v); if (v) clearError("scheduled"); }}
                      error={errors.scheduled ?? undefined}
                    />
                  </div>

                  <FormField label="Адрес" icon={MapPin} required error={errors.address}>
                    <input type="text" value={address} onChange={(e) => { setAddress(e.target.value); if (e.target.value) clearError("address"); }} maxLength={255} autoComplete="street-address" placeholder="ул. Артёма, д. 1, кв. 1" className={inputClass(!!errors.address)} />
                  </FormField>

                  <FormField label="E-mail" icon={Mail}>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} autoComplete="email" placeholder="email@example.com" className={inputClass(false)} />
                  </FormField>

                  <FormField label="Комментарий" icon={MessageSquare} className="flex-1 flex flex-col">
                    <div className="relative flex-1 mb-1.5">
                      <textarea
                        value={comment}
                        onChange={(e) => { if (e.target.value.length <= 500) setComment(e.target.value); }}
                        placeholder="Особые пожелания, код домофона, этаж..."
                        className="h-full w-full resize-none rounded-xl border border-muted bg-white px-4 py-3 pr-12 text-sm transition-all duration-300 focus:border-accent focus:shadow-[0_0_0_3px_rgba(111,182,237,0.08)] focus:outline-none"
                      />
                      <span className="absolute bottom-2 right-3 text-xs text-ink-faint">
                        {comment.length}/500
                      </span>
                    </div>
                  </FormField>
                </form>

                {errors.submit && <p className="mt-4 text-sm text-red-500">{errors.submit}</p>}

                <div className="mt-auto">
                  {/* Consent */}
                  <div className="mb-5">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input type="checkbox" checked={consent}
                        onChange={(e) => { setConsent(e.target.checked); if (e.target.checked) setErrors((prev) => ({ ...prev, consent: null })); }}
                        className="mt-0.5 h-5 w-5 rounded border-muted accent-accent" />
                      <span className="text-xs text-ink-light leading-relaxed break-words">
                        Я даю согласие на обработку{" "}
                        <a href="/consent" className="text-accent underline" target="_blank" rel="noopener noreferrer">персональных данных</a>{" "}
                        и соглашаюсь с{" "}
                        <a href="/privacy" className="text-accent underline" target="_blank" rel="noopener noreferrer">политикой конфиденциальности</a>
                      </span>
                    </label>
                    {errors.consent && <p className="mt-1 text-xs text-red-500">{errors.consent}</p>}
                  </div>

                  {/* SmartCaptcha */}
                  <div className="mb-4">
                    <SmartCaptcha onToken={setCaptchaToken} />
                  </div>

                  {/* Submit */}
                  <div className="mb-4">
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={submitting || !consent || !captchaToken}
                      className="flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-caption uppercase text-white  shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.02] active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                      {submitting ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      ) : (
                        <>
                          Оставить заявку
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                    {!consent && <p className="mt-2 text-center text-xs text-ink-faint">Отметьте согласие на обработку данных</p>}
                  </div>

                  <p className="text-center text-xs text-ink-faint">Оплата картой или наличными после уборки</p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* BLOCK-11: Служба заботы (checkout) */}
          {/* Support — after grid, on mobile after form, on desktop under calculator */}
          <div className="mt-8 rounded-2xl bg-white/50 p-5 backdrop-blur-md sm:p-6 lg:mt-8">
            <h3 className="mb-2 text-caption uppercase text-ink-faint">Служба заботы</h3>
            <p className="mb-4 text-sm text-ink-light">Остались вопросы? Свяжитесь с нами</p>
            <div className="flex flex-col gap-3">
              <a href={SUPPORT_BOT_URL} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl bg-white p-3 transition-all hover:border-accent hover:shadow-sm">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-light text-accent">
                  <MessageCircle className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-600">Telegram бот</p>
                  <p className="text-xs text-gray-400">Поддержка 24/7</p>
                </div>
              </a>
              <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl bg-white p-3 transition-all hover:border-accent hover:shadow-sm">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-light text-accent">
                  <TelegramIcon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-600">Наш канал</p>
                  <p className="text-xs text-gray-400">@{CHANNEL_URL.split("/").pop()}</p>
                </div>
              </a>
              <a href={`tel:${PHONE_RAW}`}
                className="flex items-center gap-3 rounded-xl bg-white p-3 transition-all hover:border-accent hover:shadow-sm">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-light text-accent">
                  <PhoneCall className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-600">Позвонить</p>
                  <p className="text-xs text-gray-400">{PHONE_DISPLAY}</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-accent" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
