"use client";

import { useState, useEffect, useCallback } from "react";
import { Clock } from "lucide-react";
import { getSlotAvailability } from "@/lib/api/services";
import type { SlotInfo } from "@/lib/types/slot";
import { SLOT_CONFIG } from "@shared/slots";

// ─── Config ─────────────────────────────────────────────────────────────────

const CLIENT_STEP = SLOT_CONFIG.clientStepMinutes;
const MAX_ADVANCE_DAYS = SLOT_CONFIG.maxAdvanceDays;
const MIN_LEAD_HOURS = SLOT_CONFIG.minLeadHours;
const LAST_SLOT_HOUR = SLOT_CONFIG.workingHours.end - 1;

const MONTHS_SHORT = [
  "янв", "фев", "мар", "апр", "май", "июн",
  "июл", "авг", "сен", "окт", "ноя", "дек",
];

// ─── Helpers ────────────────────────────────────────────────────────────────

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// ─── Types ──────────────────────────────────────────────────────────────────

interface ClientSlotPickerProps {
  value: string;                    // "YYYY-MM-DDTHH:MM"
  onChange: (iso: string) => void;
  mode?: "booking" | "callback";
  error?: string;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function ClientSlotPicker({
  value,
  onChange,
  mode = "booking",
  error,
}: ClientSlotPickerProps) {
  const today = startOfDay(new Date());

  // Check if today has any available slots (need lead time before last slot)
  const now = new Date();
  const todayHasSlots = (now.getHours() + MIN_LEAD_HOURS) <= LAST_SLOT_HOUR;

  // Parse current value
  const parseValue = useCallback((val: string) => {
    if (!val) {
      const defaultDate = todayHasSlots ? today : (() => { const d = new Date(today); d.setDate(d.getDate() + 1); return d; })();
      return { date: formatDateISO(defaultDate), time: "" };
    }
    const [date, time] = val.split("T");
    return { date: date || formatDateISO(today), time: time || "" };
  }, [today, todayHasSlots]);

  const { date: selectedDate, time: selectedTime } = parseValue(value);

  // Generate 7 dates — start from tomorrow if today has no slots
  const startOffset = todayHasSlots ? 0 : 1;
  const dates = Array.from({ length: MAX_ADVANCE_DAYS }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() + startOffset + i);
    return d;
  });

  // Slots state
  const [slots, setSlots] = useState<SlotInfo[]>([]);

  // Fetch slots when date changes
  useEffect(() => {
    let cancelled = false;

    getSlotAvailability(selectedDate, CLIENT_STEP)
      .then((res) => {
        if (!cancelled) {
          setSlots(res.slots);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSlots([]);
        }
      });

    return () => { cancelled = true; };
  }, [selectedDate]);

  // Handle date click
  function handleDateClick(date: Date) {
    const dateStr = formatDateISO(date);
    onChange(`${dateStr}T${selectedTime || "09:00"}`);
  }

  // Handle slot click
  function handleSlotClick(time: string, status: SlotInfo["status"]) {
    if (status !== "available") return;
    onChange(`${selectedDate}T${time}`);
  }

  return (
    <div className="space-y-4">
      {/* Date Circles */}
      <div className="flex gap-1.5 sm:gap-3 justify-center overflow-x-auto pt-2 pb-1">
        {dates.map((date) => {
          const dateStr = formatDateISO(date);
          const isSelected = dateStr === selectedDate;
          const dayNum = date.getDate();
          const monthLabel = MONTHS_SHORT[date.getMonth()];

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => handleDateClick(date)}
              className={`
                flex-shrink-0 flex flex-col items-center gap-1 sm:gap-1
                transition-all duration-150
              `}
            >
              <div
                className={`
                  w-10 h-10 sm:w-10 sm:h-10 rounded-full flex flex-col items-center justify-center
                  transition-all duration-150
                  ${isSelected
                    ? "bg-accent text-white shadow-md shadow-accent/30"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }
                `}
              >
                <span className={`text-base sm:text-base font-semibold leading-none ${isSelected ? "text-white" : "text-gray-900"}`}>
                  {dayNum}
                </span>
                <span className={`text-[9px] sm:text-[9px] leading-none sm:-mt-1 ${isSelected ? "text-white/80" : "text-gray-400"}`}>
                  {monthLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Time Slots */}
      <div>
        <p className="mb-3 flex items-center gap-1.5 pl-2 text-xs uppercase text-ink-faint">
          <Clock className="h-3 w-3" />
          {mode === "callback" ? "Выберите время" : "Доступное время"}
          <span className="text-accent">*</span>
        </p>

        <div
          className={`mb-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
            selectedTime
              ? "border-accent/25 bg-accent/5 text-ink-light"
              : "border-accent/40 bg-accent/10 text-ink"
          }`}
          aria-live="polite"
        >
          <Clock className="h-4 w-4 shrink-0 text-accent" />
          {selectedTime
            ? <>Выбрано время: <strong className="text-ink">{selectedTime}</strong>. Нажмите на другой свободный слот, чтобы изменить.</>
            : <>Нажмите на удобное свободное время ниже, чтобы продолжить оформление.</>}
        </div>

        {slots.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">
            Нет доступных слотов на эту дату
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {slots.map((slot) => {
              const isSelected = slot.time === selectedTime;
              const isDisabled = slot.status !== "available";

              return (
                <button
                  key={slot.time}
                  type="button"
                  onClick={() => handleSlotClick(slot.time, slot.status)}
                  disabled={isDisabled}
                  className={`
                    px-2 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 border
                    ${isSelected
                      ? "bg-accent border-accent text-white shadow-md shadow-accent/30"
                      : isDisabled
                        ? "bg-gray-50 text-gray-300 cursor-not-allowed line-through border-gray-100"
                        : "bg-white border-gray-200 text-gray-900 hover:border-accent/50 hover:text-accent"
                    }
                  `}
                >
                  {slot.time}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <p className="text-sm text-red-500 mt-2">{error}</p>
      )}
    </div>
  );
}
