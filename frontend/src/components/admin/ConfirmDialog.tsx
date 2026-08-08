"use client";

import { motion, AnimatePresence } from "framer-motion";

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Подтвердить",
  cancelLabel = "Отмена",
  extraLabel,
  danger = false,
  accentLeft = false,
  onConfirm,
  onCancel,
  onExtra,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  extraLabel?: string;
  danger?: boolean;
  accentLeft?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onExtra?: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-dialog bg-black/40"
            onClick={onCancel}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed inset-0 z-dialog flex items-center justify-center p-4"
            onClick={onCancel}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4">
                <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
                <p className="mt-1 text-xs text-gray-500">{message}</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={accentLeft ? onConfirm : onCancel}
                  className={`rounded-lg px-4 py-0.5 text-xs font-medium transition-colors ${
                    accentLeft
                      ? `text-white ${danger ? "bg-red-600 hover:bg-red-700" : "bg-accent hover:bg-accent-hover"}`
                      : "border border-gray-200 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {accentLeft ? confirmLabel : cancelLabel}
                </button>
                <button
                  onClick={accentLeft ? onCancel : onConfirm}
                  className={`rounded-lg px-4 py-0.5 text-xs font-medium transition-colors ${
                    accentLeft
                      ? "border border-gray-200 text-gray-700 hover:bg-gray-50"
                      : `text-white ${danger ? "bg-red-600 hover:bg-red-700" : "bg-accent hover:bg-accent-hover"}`
                  }`}
                >
                  {accentLeft ? cancelLabel : confirmLabel}
                </button>
                {onExtra && (
                  <button
                    onClick={onExtra}
                    className="col-span-2 rounded-lg border border-gray-200 px-4 py-0.5 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    {extraLabel}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
