"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, XCircle, Loader2, Phone } from "lucide-react";
import { processOrder, getWorkers } from "@/lib/api/services";
import type { Order, Worker } from "@/lib/types/order";
import { CallbackDateTimePicker } from "@/components/ui/DateTimePicker";
import { useScrollLock } from "@/lib/hooks/useScrollLock";
import { POST_SUCCESS_DELAY_MS } from "@/constants/ui";
import { getDefaultCallbackTime, toLocalISO } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";

type StepResult = "CALLBACK" | "DECLINED" | "ACCEPTED";

export function ProcessOrderModal({
  order,
  onClose,
  onComplete,
}: {
  order: Order | null;
  onClose: () => void;
  onComplete: () => void;
}) {
  const [selectedResult, setSelectedResult] = useState<StepResult | null>(null);
  const [comment, setComment] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [nextFollowUpAt, setNextFollowUpAt] = useState(getDefaultCallbackTime);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
  const [teamBudget, setTeamBudget] = useState("");
  const [workerPay, setWorkerPay] = useState<Record<string, { payType: string; payValue: string }>>({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { toast } = useToast();

  const contentRef = useRef<HTMLDivElement>(null);
  useScrollLock(contentRef, !!order);

  useEffect(() => {
    if (selectedResult === "ACCEPTED") {
      getWorkers().then((w) => {
        setWorkers(w);
        // Initialize selectedWorkerIds from order's existing workers
        if (order?.workers && order.workers.length > 0) {
          setSelectedWorkerIds(order.workers.map((ow) => ow.id));
          // Initialize pay data from existing workers
          const payMap: Record<string, { payType: string; payValue: string }> = {};
          for (const ow of order.workers) {
            payMap[ow.id] = {
              payType: (ow as any).payType || "fixed",
              payValue: (ow as any).payValue || "0",
            };
          }
          setWorkerPay(payMap);
        }
        if (order?.teamBudget) {
          setTeamBudget(order.teamBudget);
        }
      }).catch(() => {});
    }
  }, [selectedResult]);

  if (!order) return null;

  // order is guaranteed non-null after this point
  const orderId = order.id;

  async function handleSubmit() {
    if (!selectedResult || loading) return;
    setLoading(true);
    try {
      const payload: Record<string, unknown> = { result: selectedResult };

      if (selectedResult === "CALLBACK") {
        if (!nextFollowUpAt) {
          setLoading(false);
          return;
        }
        payload.nextFollowUpAt = toLocalISO(nextFollowUpAt);
        if (comment.trim()) payload.managerNotes = comment.trim();
      }

      if (selectedResult === "DECLINED") {
        if (cancelReason.trim()) payload.cancelReason = cancelReason.trim();
        if (comment.trim()) payload.managerNotes = comment.trim();
      }

      if (selectedResult === "ACCEPTED") {
        if (selectedWorkerIds.length > 0) {
          payload.assignedWorkers = selectedWorkerIds.map((wid) => ({
            workerId: wid,
            payType: workerPay[wid]?.payType || "fixed",
            payValue: Number(workerPay[wid]?.payValue || 0),
          }));
        }
        if (teamBudget) {
          payload.teamBudget = Number(teamBudget);
        }
        if (comment.trim()) payload.managerNotes = comment.trim();
      }

      await processOrder(orderId, payload as unknown as Parameters<typeof processOrder>[1]);
      setSuccess(true);
      setTimeout(() => {
        onComplete();
        onClose();
      }, POST_SUCCESS_DELAY_MS);
    } catch (err: any) {
      const msg = err?.message || "Ошибка сохранения";
      toast(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  function toggleWorker(id: string) {
    setSelectedWorkerIds((prev) =>
      prev.includes(id) ? prev.filter((w) => w !== id) : [...prev, id]
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        key="overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          key="modal"
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Обработка заявки
              </h2>
              <p className="text-sm text-gray-500 mt-0.5">
                #{order.displayId || order.id.slice(0, 8)}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div ref={contentRef} className="px-6 py-5 max-h-[70vh] overflow-y-auto">
            {success ? (
              <div className="flex flex-col items-center py-12 gap-3">
                <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center">
                  <Check className="w-8 h-8 text-green-600" />
                </div>
                <p className="text-lg font-medium text-gray-900">Готово</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-gray-500 mb-2">
                  Выберите результат звонка:
                </p>

                {/* DECLINED */}
                <div className={`rounded-xl border-2 overflow-hidden transition-colors ${
                  selectedResult === 'DECLINED' ? 'border-red-400 bg-red-50' : 'border-red-200 bg-red-50/50 hover:border-red-300'
                }`}>
                  <button
                    onClick={() => setSelectedResult(selectedResult === "DECLINED" ? null : "DECLINED")}
                    className="w-full flex items-center gap-4 p-4 text-left group"
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                      selectedResult === "DECLINED" ? "bg-red-200" : "bg-red-100 group-hover:bg-red-200"
                    }`}>
                      <XCircle className="w-6 h-6 text-red-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">Отказ</p>
                      <p className="text-sm text-gray-500">Клиент отказался от услуги</p>
                    </div>
                    <svg className={`w-5 h-5 text-gray-400 transition-transform ${selectedResult === "DECLINED" ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                  </button>
                  <AnimatePresence>
                    {selectedResult === "DECLINED" && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-0 space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                              Причина отказа
                            </label>
                            <textarea
                              value={cancelReason}
                              onChange={(e) => setCancelReason(e.target.value)}
                              rows={3}
                              placeholder="Почему клиент отказался..."
                              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                              Заметки менеджера
                            </label>
                            <textarea
                              value={comment}
                              onChange={(e) => setComment(e.target.value)}
                              rows={2}
                              placeholder="Необязательные заметки..."
                              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                            />
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* CALLBACK */}
                <div className={`rounded-xl border-2 overflow-hidden transition-colors ${
                  selectedResult === "CALLBACK" ? "border-amber-400 bg-amber-50" : "border-amber-200 bg-amber-50/50 hover:border-amber-300"
                }`}>
                  <button
                    onClick={() => setSelectedResult(selectedResult === "CALLBACK" ? null : "CALLBACK")}
                    className="w-full flex items-center gap-4 p-4 text-left group"
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                      selectedResult === "CALLBACK" ? "bg-amber-200" : "bg-amber-100 group-hover:bg-amber-200"
                    }`}>
                      <Phone className="w-6 h-6 text-amber-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">Перезвонить</p>
                      <p className="text-sm text-gray-500">Клиент попросил перезвонить</p>
                    </div>
                    <svg className={`w-5 h-5 text-gray-400 transition-transform ${selectedResult === "CALLBACK" ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                  </button>
                  <AnimatePresence>
                    {selectedResult === "CALLBACK" && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-0 space-y-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                              Дата и время следующего звонка *
                            </label>
                            <CallbackDateTimePicker value={nextFollowUpAt} onChange={setNextFollowUpAt} />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                              Комментарий
                            </label>
                            <textarea
                              value={comment}
                              onChange={(e) => setComment(e.target.value)}
                              rows={3}
                              placeholder="Необязательный комментарий..."
                              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                            />
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* ACCEPTED */}
                <div className={`rounded-xl border-2 overflow-hidden transition-colors ${
                  selectedResult === "ACCEPTED" ? "border-green-400 bg-green-50" : "border-green-200 bg-green-50/50 hover:border-green-300"
                }`}>
                  <button
                    onClick={() => setSelectedResult(selectedResult === "ACCEPTED" ? null : "ACCEPTED")}
                    className="w-full flex items-center gap-4 p-4 text-left group"
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                      selectedResult === "ACCEPTED" ? "bg-green-200" : "bg-green-100 group-hover:bg-green-200"
                    }`}>
                      <Check className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">Согласился</p>
                      <p className="text-sm text-gray-500">Клиент согласился — подтвердите заявку</p>
                    </div>
                    <svg className={`w-5 h-5 text-gray-400 transition-transform ${selectedResult === "ACCEPTED" ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                  </button>
                  <AnimatePresence>
                    {selectedResult === "ACCEPTED" && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-0 space-y-4">
                          {/* Team Budget */}
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">
                              Бюджет команды (₽)
                            </label>
                            <input
                              type="number"
                              value={teamBudget}
                              onChange={(e) => setTeamBudget(e.target.value)}
                              placeholder="0"
                              min="0"
                              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                            />
                          </div>

                          {/* Workers */}
                          {workers.length > 0 && (
                            <div>
                              <label className="block text-xs font-medium text-gray-500 mb-2">
                                Исполнители
                              </label>
                              <div className="space-y-2 max-h-60 overflow-y-auto">
                                {workers.map((w) => {
                                  const isSelected = selectedWorkerIds.includes(w.id);
                                  const pay = workerPay[w.id] || { payType: "fixed", payValue: "0" };
                                  return (
                                    <div
                                      key={w.id}
                                      className={`rounded-lg border p-2.5 transition-colors ${
                                        isSelected
                                          ? "bg-green-100 border-green-300"
                                          : "hover:bg-gray-50 border-transparent"
                                      }`}
                                    >
                                      <label className="flex items-center gap-3 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={() => toggleWorker(w.id)}
                                          className="w-4 h-4 rounded border-gray-300 text-accent focus:ring-accent"
                                        />
                                        <span className="text-sm font-medium text-gray-900">
                                          {w.name}
                                        </span>
                                        {w.phone && (
                                          <span className="text-xs text-gray-400 ml-auto">
                                            {w.phone}
                                          </span>
                                        )}
                                      </label>
                                      {isSelected && (
                                        <div className="mt-2 flex items-center gap-2 ml-7">
                                          <select
                                            value={pay.payType}
                                            onChange={(e) => setWorkerPay((prev) => ({
                                              ...prev,
                                              [w.id]: { ...prev[w.id], payType: e.target.value },
                                            }))}
                                            className="rounded-lg border border-gray-200 px-2 py-1 text-xs bg-white"
                                          >
                                            <option value="fixed">₽ Фикс</option>
                                            <option value="percent">% Процент</option>
                                          </select>
                                          <input
                                            type="number"
                                            key={w.id + '-pay-' + pay.payType}
                                            defaultValue={pay.payValue === "0" ? "" : pay.payValue}
                                            onBlur={(e) => setWorkerPay((prev) => ({
                                              ...prev,
                                              [w.id]: { ...prev[w.id], payValue: e.target.value || "0" },
                                            }))}
                                            placeholder={pay.payType === "percent" ? "%" : "₽"}
                                            min="0"
                                            className="w-24 rounded-lg border border-gray-200 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-accent"
                                          />
                                          <span className="text-xs text-gray-400">
                                            {pay.payType === "percent" ? "%" : "₽"}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Comment */}
                          <div>
                            <label className="block text-xs font-medium text-gray-500 mb-1">
                              Комментарий
                            </label>
                            <textarea
                              value={comment}
                              onChange={(e) => setComment(e.target.value)}
                              rows={2}
                              placeholder="Необязательный комментарий..."
                              className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                            />
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          {!success && selectedResult && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 bg-gray-50">
              <button
                onClick={() => {
                  setSelectedResult(null);
                  setComment("");
                  setCancelReason("");
                  setNextFollowUpAt("");
                  setSelectedWorkerIds([]);
                }}
                className="px-4 py-2.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
              >
                Назад
              </button>
              <button
                onClick={handleSubmit}
                disabled={
                  loading ||
                  (selectedResult === "CALLBACK" && !nextFollowUpAt)
                }
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {selectedResult === "CALLBACK" ? "Сохранить" : "Подтвердить"}
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
