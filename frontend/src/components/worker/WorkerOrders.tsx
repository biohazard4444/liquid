"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, Check, Wallet } from "lucide-react";
import { getWorkerOrders } from "@/lib/api/services";
import { clearAuthSession } from "@/lib/admin/auth";
import { formatDate, formatPrice } from "@/lib/utils";
import { additionalServiceNames } from "@/constants/calculator-data";
import { ORDER_STATUS } from "@/constants/statuses";
import type { Order } from "@/lib/types/order";

type TabFilter = "current" | "completed";

export function WorkerOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabFilter>("current");

  const loadOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getWorkerOrders();
      setOrders(data);
    } catch (err: any) {
      console.error("Failed to load orders:", err);
      if (err?.status === 401) {
        clearAuthSession();
        window.location.reload();
        return;
      }
      setError("Не удалось загрузить заказы");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadOrders(); }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (activeTab === "current") {
        return o.status === ORDER_STATUS.CONFIRMED || o.status === ORDER_STATUS.IN_PROGRESS;
      }
      return o.status === ORDER_STATUS.COMPLETED;
    });
  }, [orders, activeTab]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-accent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl bg-white py-20 shadow-sm">
        <p className="text-sm text-gray-500">{error}</p>
        <button onClick={loadOrders} className="rounded-full bg-gray-100 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-200 transition-colors">
          Попробовать снова
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold text-gray-900">Мои заказы</h2>
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
          {filteredOrders.length}
        </span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg border border-gray-200 bg-white p-1 w-fit">
        <button
          onClick={() => setActiveTab("current")}
          className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
            activeTab === "current" ? "bg-gray-100 text-gray-900" : "text-gray-400 hover:text-gray-600"
          }`}
        >
          Текущие
        </button>
        <button
          onClick={() => setActiveTab("completed")}
          className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
            activeTab === "completed" ? "bg-gray-100 text-gray-900" : "text-gray-400 hover:text-gray-600"
          }`}
        >
          Завершённые
        </button>
      </div>

      {/* Empty state */}
      {filteredOrders.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-white py-16 shadow-sm">
          <Check className="h-10 w-10 text-gray-300" />
          <p className="text-sm text-gray-500">
            {activeTab === "current" ? "Нет текущих заказов" : "Нет завершённых заказов"}
          </p>
        </div>
      )}

      {/* Order cards */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredOrders.map((order) => {
            return (
              <div
                key={order.id}
                className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden"
              >
                {/* Header: date */}
                <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span>{formatDate(order.scheduledStart)}</span>
                    <span className="ml-auto font-mono text-sm text-gray-400">#{order.displayId || order.id.slice(-6).toUpperCase()}</span>
                  </div>
                </div>

                <div className="px-4 py-3 space-y-3">
                  {/* Client */}
                  <div>
                    <div className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">Клиент</div>
                    <div className="text-sm font-semibold text-gray-900">{order.customerName}</div>
                    <a href={`tel:${order.customerPhone}`} className="text-sm text-accent hover:underline">{order.customerPhone}</a>
                  </div>

                  {/* Address */}
                  <div>
                    <div className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">Адрес</div>
                    <div className="text-sm text-gray-700">{order.addressLine1 || "Не указан"}{order.city ? `, ${order.city}` : ""}</div>
                  </div>

                  {/* Service */}
                  <div>
                    <div className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">Уборка</div>
                    <div className="text-sm font-medium text-gray-900">{order.serviceTitle}</div>
                    {order.areaValue && <div className="text-xs text-gray-500 mt-0.5">{order.areaValue} м²</div>}
                  </div>

                  {/* Addons */}
                  {order.addons && order.addons.length > 0 && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">Доп. услуги</div>
                      <div className="flex flex-wrap gap-1">
                        {order.addons.map((a) => {
                          const name = additionalServiceNames[a.slug] || a.slug;
                          return (
                            <span key={a.slug} className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">
                              {name} ×{a.qty}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Prices */}
                  <div className="flex items-center gap-4 pt-1">
                    {order.myPayAmount && Number(order.myPayAmount) > 0 && (
                      <div className="flex items-center gap-1.5">
                        <Wallet className="h-3.5 w-3.5 text-accent" />
                        <span className="text-sm font-semibold text-accent">{formatPrice(order.myPayAmount, false)}</span>
                      </div>
                    )}
                    {order.quotedPrice && (
                      <div className="text-sm text-gray-500">
                        Итого: <span className="font-semibold text-gray-900">{formatPrice(order.quotedPrice)}</span>
                      </div>
                    )}
                  </div>

                  {/* Comments */}
                  {(order.comment || order.managerNotes) && (
                    <div className="space-y-1.5 pt-1">
                      {order.comment && (
                        <div className="text-xs text-gray-500">
                          <span className="text-gray-400">Комментарий:</span> {order.comment}
                        </div>
                      )}
                      {order.managerNotes && (
                        <div className="text-xs text-gray-500">
                          <span className="text-gray-400">Менеджер:</span> {order.managerNotes}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
