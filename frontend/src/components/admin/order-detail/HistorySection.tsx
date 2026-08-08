"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, ChevronDown } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { FIELD_LABELS, STATUS_LABELS, FIELD_STATUS_LABELS } from "@/lib/admin/labels";
import { additionalServiceNames } from "@/constants/calculator-data";

interface AuditLogEntry {
  id: string;
  createdAt: string;
  actorNames: string[];
  actionLabels: string[];
  changes: Record<string, { before: unknown; after: unknown }>;
}

interface HistorySectionProps {
  auditLogs: AuditLogEntry[];
  workerMap: Map<string, string>;
}

const DATETIME_FIELDS = new Set(["scheduledStart", "scheduledEnd", "cleaningStartedAt", "cleaningFinishedAt", "nextFollowUpAt"]);
const STATUS_FIELDS = new Set(["status", "callProcessStatus", "callStatus", "source"]);

function resolveValue(field: string, val: unknown, workerMap: Map<string, string>): string {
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
}

export function HistorySection({ auditLogs, workerMap }: HistorySectionProps) {
  const [showHistory, setShowHistory] = useState(false);

  return (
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
                          <span className="text-red-400">{resolveValue(field, diff.before, workerMap)}</span>
                          {" → "}
                          <span className="text-green-600">{resolveValue(field, diff.after, workerMap)}</span>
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
  );
}
