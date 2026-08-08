"use client";

import { useState, useEffect } from "react";
import { Users } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import type { Worker } from "@/lib/types/order";
import { getWorkers } from "@/lib/api/services";

interface WorkersSectionProps {
  orderWorkers: { id: string; name: string; phone?: string | null; payType?: string; payValue?: string }[];
  teamBudget: string | null;
  selectedWorkerIds: string[];
  workerPay: Record<string, { payType: string; payValue: string }>;
  onSelectedWorkersChange: (ids: string[]) => void;
  onWorkerPayChange: (workerId: string, pay: { payType: string; payValue: string }) => void;
}

export function WorkersSection({
  orderWorkers, teamBudget, selectedWorkerIds, workerPay,
  onSelectedWorkersChange, onWorkerPayChange
}: WorkersSectionProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [allWorkers, setAllWorkers] = useState<Worker[]>([]);

  useEffect(() => {
    if (showPicker && allWorkers.length === 0) {
      getWorkers().then(setAllWorkers).catch(() => {});
    }
  }, [showPicker]);

  const togglePicker = (e: React.MouseEvent) => {
    const panel = (e.currentTarget.closest("aside") || e.currentTarget.closest("[class*='overflow-y-auto']")) as HTMLElement | null;
    const scrollY = panel ? panel.scrollTop : 0;
    if (!showPicker) onSelectedWorkersChange(orderWorkers.map((w) => w.id));
    setShowPicker(!showPicker);
    requestAnimationFrame(() => { if (panel) panel.scrollTop = scrollY; });
  };

  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
        <Users className="h-3.5 w-3.5" /> Исполнители
      </h3>
      {teamBudget && (
        <div className="mb-2 text-xs text-gray-500">
          Бюджет команды: <span className="font-medium text-gray-700">{formatPrice(teamBudget)}</span>
        </div>
      )}
      {orderWorkers.length > 0 ? (
        <div className="space-y-1.5">
          {orderWorkers.map((w) => {
            const pay = workerPay[w.id] || { payType: w.payType || "fixed", payValue: String(w.payValue || "0") };
            return (
              <div key={w.id} className="rounded-lg bg-white px-3 py-2 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-800">{w.name}</span>
                    {w.phone && <span className="text-xs text-gray-400">{w.phone}</span>}
                  </div>
                  <button onClick={() => onSelectedWorkersChange(selectedWorkerIds.filter((id) => id !== w.id))}
                    className="text-[10px] text-gray-400 hover:text-red-500 transition-colors">
                    Убрать
                  </button>
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <select value={pay.payType}
                    onChange={(e) => onWorkerPayChange(w.id, { ...pay, payType: e.target.value })}
                    className="rounded border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-600 outline-none focus:border-accent">
                    <option value="fixed">Фикс (₽)</option>
                    <option value="percent">Процент (%)</option>
                  </select>
                  <input type="number" inputMode="numeric" min={0}
                    key={w.id + '-pay-' + pay.payType}
                    defaultValue={pay.payValue === "0" ? "" : pay.payValue}
                    onBlur={(e) => onWorkerPayChange(w.id, { ...pay, payValue: e.target.value || "0" })}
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
        <button onClick={togglePicker}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
          <Users className="h-3 w-3" /> {showPicker ? "Закрыть" : "Назначить"}
        </button>
      </div>
      <div className="overflow-hidden transition-all duration-200 ease-in-out"
        style={{ maxHeight: showPicker ? "320px" : "0px", opacity: showPicker ? 1 : 0, marginTop: showPicker ? "8px" : "0px" }}>
        <div className="rounded-lg border border-gray-100 bg-white p-3 space-y-1.5 max-h-60 overflow-y-auto">
          {allWorkers.length === 0 ? (
            <p className="text-xs text-gray-400">Нет доступных работников</p>
          ) : allWorkers.map((w) => {
            const isSelected = selectedWorkerIds.includes(w.id);
            const pay = workerPay[w.id] || { payType: "fixed", payValue: "0" };
            return (
              <div key={w.id} className={`rounded-lg p-1.5 ${isSelected ? "bg-accent/5" : "hover:bg-gray-50"}`}>
                <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input type="checkbox" checked={isSelected}
                    onChange={(e) => {
                      const panel = (e.currentTarget.closest("aside")) as HTMLElement | null;
                      const scrollY = panel ? panel.scrollTop : 0;
                      onSelectedWorkersChange(e.target.checked ? [...selectedWorkerIds, w.id] : selectedWorkerIds.filter((id) => id !== w.id));
                      if (e.target.checked && !workerPay[w.id]) {
                        onWorkerPayChange(w.id, { payType: "fixed", payValue: "0" });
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
                      onChange={(e) => onWorkerPayChange(w.id, { ...pay, payType: e.target.value })}
                      className="rounded border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-600 outline-none focus:border-accent">
                      <option value="fixed">Фикс (₽)</option>
                      <option value="percent">Процент (%)</option>
                    </select>
                    <input type="number" inputMode="numeric" min={0}
                      key={w.id + '-pay-' + pay.payType}
                      defaultValue={pay.payValue === "0" ? "" : pay.payValue}
                      onBlur={(e) => onWorkerPayChange(w.id, { ...pay, payValue: e.target.value || "0" })}
                      className="w-20 rounded border border-gray-200 bg-white px-2 py-0.5 text-[11px] text-gray-700 outline-none focus:border-accent text-center"
                      placeholder={pay.payType === "percent" ? "%" : "₽"} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
