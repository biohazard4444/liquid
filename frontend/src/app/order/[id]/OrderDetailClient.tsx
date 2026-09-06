"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  XCircle,
  PhoneCall,
  Send,
  Home,
  Star,
  Headphones,
} from "lucide-react";
import { TelegramIcon } from "@/components/ui/TelegramIcon";
import { additionalServiceNames } from "@/constants/calculator-data";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageLoader } from "@/components/ui/loader";
import { api } from "@/lib/api/client";
import { formatPrice, formatDate } from "@/lib/utils";
import { PHONE_RAW, PHONE_DISPLAY, CHANNEL_URL, SUPPORT_URL } from "@/constants/contacts";
import { ORDER_REFRESH_INTERVAL_MS } from "@/constants/ui";
import { ACCENT_COLOR, STATUS_NEW, STATUS_CONFIRMED, STATUS_IN_PROGRESS, STATUS_FINISHED } from "@/constants/colors";
import { ORDER_STATUS } from "@/constants/statuses";

// ─── Progress Bar Config ────────────────────────────────────────────────────

const progressSteps = [
  { key: ORDER_STATUS.NEW,         label: "Создана",   hex: STATUS_NEW, description: "Спасибо, заявка получена. Менеджер скоро свяжется с вами, чтобы уточнить детали." },
  { key: ORDER_STATUS.CONFIRMED,   label: "Принята",   hex: STATUS_CONFIRMED, description: "Все подтверждено. Мы уже назначили исполнителей и готовимся к выезду." },
  { key: ORDER_STATUS.IN_PROGRESS, label: "Уборка",    hex: STATUS_IN_PROGRESS, description: "Работа в процессе. Скоро все будет чисто и аккуратно." },
  { key: "FINISHED",    label: "Завершена",  hex: STATUS_FINISHED, description: "Спасибо за заказ! Будем рады снова помочь вам с уборкой." },
];

function getStepIndex(status: string): number {
  // Backend sends COMPLETED, but UI uses FINISHED
  const normalized = status === ORDER_STATUS.COMPLETED ? "FINISHED" : status;
  const idx = progressSteps.findIndex((s) => s.key === normalized);
  return idx >= 0 ? idx : 0;
}

// ─── Progress Bar ──────────────────────────────────────────────────────────

function ProgressBar({ status }: { status: string }) {
  if (status === ORDER_STATUS.CANCELLED) {
    return (
      <div className="rounded-2xl p-6 text-center">
        <XCircle className="mx-auto h-12 w-12 text-red-400" />
        <p className="mt-3 text-base font-medium text-gray-700">Заявка отменена</p>
        <p className="mt-1 text-sm text-gray-500">Вы отменили заказ. Ждём вас в будущем!</p>
      </div>
    );
  }

  const currentIdx = getStepIndex(status);

  return (
    <div className="w-full px-2 sm:px-6" style={{ maxWidth: "400px", margin: "0 auto" }}>
      {/* Steps grid: 4 equal columns */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)" }}>
        {progressSteps.map((step, i) => {
          const isCompleted = i < currentIdx;
          const isCurrent = i === currentIdx;
          return (
            <div key={step.key} style={{ textAlign: "center" }}>
              {/* Circle — block with auto margins centers it in the cell */}
              <div
                className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-all duration-300 sm:h-10 sm:w-10 ${
                  isCompleted ? "" : isCurrent ? "" : "bg-gray-200"
                }`}
                style={
                  isCompleted
                    ? { backgroundColor: ACCENT_COLOR }
                    : isCurrent
                      ? { backgroundColor: ACCENT_COLOR, boxShadow: "0 0 0 4px rgba(111,182,237,0.3), 0 0 16px rgba(111,182,237,0.5)", animation: "pulse-glow 2s ease-in-out infinite" }
                      : undefined
                }
              >
                <span className={`text-sm font-medium ${isCompleted || isCurrent ? "text-white" : "text-gray-400"}`}>
                  {i + 1}
                </span>
              </div>
              {/* Label */}
              <div
                className={`mt-1.5 text-[10px] leading-tight sm:text-xs ${
                  isCompleted || isCurrent ? "font-medium text-ink" : "text-gray-400"
                }`}
              >
                {step.label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Description */}
      <p className="mt-4 text-center text-sm text-ink-light">
        {progressSteps[currentIdx]?.description}
      </p>

    </div>
  );
}

// ─── Rating Block ────────────────────────────────────────────────────────

const LIKE_TAGS = [
  "Приехали вовремя",
  "Очень чисто убрали",
  "Вежливые исполнители",
  "Использовали качественные средства",
  "Уложились в срок",
];

const DISLIKE_TAGS = [
  "Опоздали",
  "Убрали не всё",
  "Забыли доп.услугу",
  "Долго убирали",
  "Не понравилось общение",
];

function RatingBlock({ orderId, onRated }: { orderId: string; onRated: (rating: number, comment: string) => void }) {
  const [hovered, setHovered] = useState(0);
  const [selected, setSelected] = useState(0);
  const [likes, setLikes] = useState<string[]>([]);
  const [dislikes, setDislikes] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const labels: Record<number, string> = {
    1: "Плохо",
    2: "Не очень",
    3: "Нормально",
    4: "Хорошо",
    5: "Отлично",
  };

  const toggleLike = (tag: string) =>
    setLikes((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);

  const toggleDislike = (tag: string) =>
    setDislikes((prev) => prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]);

  const handleSubmit = async () => {
    if (!selected) return;
    setSubmitting(true);
    try {
      const payload = {
        text: comment.trim() || undefined,
        likes: likes.length > 0 ? likes : undefined,
        dislikes: dislikes.length > 0 ? dislikes : undefined,
      };
      const commentStr = (payload.text || payload.likes || payload.dislikes)
        ? JSON.stringify(payload)
        : undefined;
      await api.patch(`/orders/${orderId}/rate`, { rating: selected, comment: commentStr });
      onRated(selected, commentStr || "");
      setSubmitted(true);
    } catch (err) {
      console.error("Failed to rate order:", err);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="overflow-hidden rounded-2xl border border-white/40 bg-white/50 p-5 backdrop-blur-md sm:p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
          <Star className="h-6 w-6 text-green-600" fill="currentColor" />
        </div>
        <p className="text-sm font-medium text-ink">Спасибо за оценку!</p>
        <p className="mt-1 text-xs text-ink-light">Ваш отзыв поможет нам стать лучше</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-white/40 bg-white/50 p-5 backdrop-blur-md sm:p-6">
      <h2 className="mb-1 text-center text-caption uppercase font-semibold text-ink">Оцените уборку</h2>
      <p className="mb-4 text-center text-sm text-ink-light">Помогите нам стать лучше</p>

      {/* Stars */}
      <div className="flex items-center justify-center gap-1.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => { setSelected(star); if (star >= 4) setDislikes([]); else setLikes([]); }}
            className="transition-transform duration-150 hover:scale-110 active:scale-95"
          >
            <Star
              className={`h-8 w-8 transition-colors duration-150 ${
                star <= (hovered || selected)
                  ? "text-accent"
                  : "text-gray-200"
              }`}
              fill={star <= (hovered || selected) ? "currentColor" : "none"}
              strokeWidth={star <= (hovered || selected) ? 0 : 1.5}
            />
          </button>
        ))}
      </div>

      {/* Label */}
      <p className="mt-2 text-center text-sm font-medium text-ink h-5">
        {(hovered || selected) ? labels[hovered || selected] : ""}
      </p>

      {/* Likes — shown when 4-5 stars */}
      {selected >= 4 && (
        <div className="mt-5">
          <p className="mb-2 text-xs font-medium text-ink-light">Что понравилось</p>
          <div className="flex flex-wrap gap-2">
            {LIKE_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleLike(tag)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  likes.includes(tag)
                    ? "bg-accent/10 border border-accent text-accent"
                    : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Dislikes — shown when 1-3 stars */}
      {selected >= 1 && selected <= 3 && (
        <div className="mt-5">
          <p className="mb-2 text-xs font-medium text-ink-light">Что не понравилось</p>
          <div className="flex flex-wrap gap-2">
            {DISLIKE_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleDislike(tag)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  dislikes.includes(tag)
                    ? "bg-accent/10 border border-accent text-accent"
                    : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Comment */}
      <div className="mt-4">
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Свой комментарий (необязательно)"
          rows={2}
          maxLength={500}
          className="w-full resize-none rounded-xl border border-muted bg-white px-4 py-3 text-sm transition-all focus:border-accent focus:outline-none focus:shadow-[0_0_0_3px_rgba(111,182,237,0.08)]"
        />
      </div>

      {/* Submit */}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={!selected || submitting}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-caption uppercase text-white shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.02] active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
      >
        {submitting ? (
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        ) : (
          "Отправить отзыв"
        )}
      </button>
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function OrderDetailClient() {
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = useState<{
    id: string;
    displayId?: string;
    status: string;
    serviceTitle: string;
    propertyType: string | null;
    areaValue: number | null;
    quotedPrice: string | null;
    currency: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string | null;
    telegramUsername: string | null;
    addressLine1: string | null;
    scheduledStart: string | null;
    comment: string | null;
    addons?: { slug: string; qty: number }[];
    reviewRating?: number | null;
    reviewComment?: string | null;
    createdAt: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      const data = await api.get<any>(`/orders/${orderId}`);
      setOrder(data);
    } catch (err) {
      console.error("Failed to load order:", err);
      setError("Не удалось загрузить заказ. Проверьте подключение.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  // Auto-refresh every 10 seconds
  useEffect(() => {
    if (!order || order.status === ORDER_STATUS.COMPLETED || order.status === ORDER_STATUS.CANCELLED) return;
    const interval = setInterval(loadOrder, ORDER_REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [order, loadOrder]);

  const shortId = order?.displayId || orderId.slice(-6).toUpperCase();

  return (
    <>
      <Header />
      <main className="min-h-screen bg-surface pt-20 pb-16 sm:pt-28">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 md:px-10">
          {loading ? (
            <PageLoader text="Загрузка статуса заявки..." />
          ) : error ? (
            <div className="flex flex-col items-center gap-4 py-32">
              <p className="text-body text-ink-light">{error}</p>
              <Link
                href="/checkout"
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-caption uppercase text-white  shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
              >
                Вернуться на главную
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              {/* BLOCK-23: Статус заявки — заголовок + прогресс-бар */}
              {/* Status Header */}
              <div className="rounded-2xl border border-white/40 bg-white/50 p-4 backdrop-blur-md sm:p-6">
                <h1 className="mb-4 text-center text-xl font-light text-ink sm:mb-6 sm:text-[1.5rem] md:text-h2">
                  Заявка №{shortId}
                </h1>

                <ProgressBar status={order?.status || ORDER_STATUS.NEW} />
              </div>

              {/* Rating Block — shown when order is completed and not yet rated */}
              {order && order.status === ORDER_STATUS.COMPLETED && order.reviewRating == null && (
                <RatingBlock
                  orderId={order.id}
                  onRated={(rating, comment) => {
                    setOrder((prev) => prev ? { ...prev, reviewRating: rating, reviewComment: comment } : prev);
                  }}
                />
              )}

              {/* BLOCK-24: Информация + Детали заказа */}
              {order && (
                <div className="overflow-hidden rounded-2xl border border-white/40 bg-white/50 p-5 backdrop-blur-md sm:p-6">
                  {/* Информация */}
                  <h2 className="mb-4 text-caption uppercase font-semibold text-ink">Информация</h2>
                  <div className="flex flex-col gap-3 text-sm">
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                      <span className="text-ink-light shrink-0">Имя</span>
                      <span className="font-medium text-ink min-w-0 break-all sm:text-right">{order.customerName}</span>
                    </div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                      <span className="text-ink-light shrink-0">Телефон</span>
                      <span className="font-medium text-ink min-w-0 break-all sm:text-right">{order.customerPhone}</span>
                    </div>
                    {order.telegramUsername && (
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                        <span className="text-ink-light shrink-0">Telegram</span>
                        <span className="font-medium text-ink min-w-0 break-all sm:text-right">@{order.telegramUsername}</span>
                      </div>
                    )}
                    {order.addressLine1 && (
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                        <span className="text-ink-light shrink-0">Адрес</span>
                        <span className="font-medium text-ink min-w-0 break-all sm:text-right">{order.addressLine1}</span>
                      </div>
                    )}
                    {order.customerEmail && (
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                        <span className="text-ink-light shrink-0">E-mail</span>
                        <span className="font-medium text-ink min-w-0 break-all sm:text-right">{order.customerEmail}</span>
                      </div>
                    )}

                    {order.comment && (
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                        <span className="text-ink-light shrink-0">Комментарий</span>
                        <span className="font-medium text-ink min-w-0 break-all sm:text-right">{order.comment}</span>
                      </div>
                    )}
                  </div>
                  <div className="my-5 border-t border-gray-200" />
                  {/* Детали заказа */}
                  <div className="mt-2">
                    <h2 className="mb-4 text-caption uppercase font-semibold text-ink">Детали заказа</h2>
                    <div className="flex flex-col gap-3 text-sm">
                      {order.propertyType && (
                        <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                          <span className="text-ink-light shrink-0">Помещение</span>
                          <span className="font-medium text-ink sm:text-right">{order.propertyType}</span>
                        </div>
                      )}
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                        <span className="text-ink-light shrink-0">Услуга</span>
                        <span className="font-medium text-ink min-w-0 break-all sm:text-right">{order.serviceTitle}</span>
                      </div>
                      {order.areaValue && (
                        <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                          <span className="text-ink-light shrink-0">Площадь</span>
                          <span className="font-medium text-ink sm:text-right">{order.areaValue} м²</span>
                        </div>
                      )}
                      {order.scheduledStart && (
                        <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                          <span className="text-ink-light shrink-0">Дата и время</span>
                          <span className="font-medium text-ink sm:text-right">{formatDate(order.scheduledStart)}</span>
                        </div>
                      )}
                      {order.addons && order.addons.length > 0 && (
                        <>
                          <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                            <span className="text-ink-light shrink-0">Доп. услуги</span>
                            <div className="flex flex-col items-start sm:items-end">
                              {order.addons.map((a, i) => (
                                <span key={i} className="font-medium text-ink">{additionalServiceNames[a.slug] || a.slug} × {a.qty}</span>
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="my-5 border-t border-gray-200" />

                  {/* Сумма */}
                  {order.quotedPrice && (
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-xs uppercase tracking-wider font-semibold text-ink">Сумма</span>
                      <span className="text-xs font-semibold text-ink">
                        {formatPrice(order.quotedPrice)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* BLOCK-25: Служба заботы (order) */}
              {/* Support Block */}
              <div className="overflow-hidden rounded-2xl border border-white/40 bg-white/50 p-5 backdrop-blur-md sm:p-6">
                <h2 className="mb-2 text-caption uppercase text-ink-faint">Служба заботы</h2>
                <p className="mb-4 text-sm text-ink-light">Остались вопросы или нужно изменить заказ?</p>
                <div className="flex flex-col gap-3">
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
                  <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl bg-white p-3 transition-all hover:border-accent hover:shadow-sm">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-light text-accent">
                      <TelegramIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-600">Наш канал</p>
                      <p className="text-xs text-gray-400">@liquid_clean</p>
                    </div>
                  </a>
                  <a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl bg-white p-3 transition-all hover:border-accent hover:shadow-sm">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-light text-accent">
                      <Headphones className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-600">Тех поддержка</p>
                      <p className="text-xs text-gray-400">@liquid_ops</p>
                    </div>
                  </a>
                </div>
                <div className="mt-5 border-t border-muted pt-5 text-center">
                  <Link href="/checkout"
                    className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-caption uppercase text-white  shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95">
                    <Home className="h-4 w-4" />
                    Вернуться на главную
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
