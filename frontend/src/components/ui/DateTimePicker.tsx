"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";

// ─── Helpers ────────────────────────────────────────────────────────────────

const MONTHS = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function parseValue(val: string) {
  if (!val) {
    const now = new Date();
    return {
      day: now.getDate(),
      month: now.getMonth() + 1,
      year: now.getFullYear(),
      hours: 10,
      minutes: 0,
    };
  }
  // Support both "YYYY-MM-DDTHH:MM" and legacy "YYYY-MM-DD-HH:MM"
  const datePart = val.split("T")[0] ?? val.split("-").slice(0, 3).join("-");
  const timePart = val.includes("T") ? val.split("T")[1] : val.split("-").slice(3, 5).join(":");
  const [y, m, d] = datePart.split("-").map(Number);
  const [h, min] = (timePart || "10:00").split(":").map(Number);
  return { day: d, month: m, year: y, hours: h, minutes: min };
}

function toISO(day: number, month: number, year: number, hours: number, minutes: number): string | null {
  if (!day || !month || !year) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

// ─── Dropdown Field ─────────────────────────────────────────────────────────

function DropdownField({
  label,
  value,
  options,
  onSelect,
  width = "w-16",
}: {
  label: string;
  value: string | number;
  options: { label: string; value: string | number }[];
  onSelect: (val: string | number) => void;
  width?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({ top: 0, left: 0, width: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        ref.current && !ref.current.contains(target) &&
        portalRef.current && !portalRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleToggle = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setPos({ top: rect.bottom + 4, left: rect.left, width: rect.width });
    }
    setOpen(!open);
  };

  const handleSelect = (val: string | number) => {
    onSelect(val);
    setOpen(false);
  };

  const selected = options.find((o) => String(o.value) === String(value));

  return (
    <div ref={ref} className="relative inline-block" data-lenis-prevent>
      <button
        ref={btnRef}
        type="button"
        onClick={handleToggle}
        className={`${width} px-2 py-1.5 text-center text-sm font-medium rounded-lg border border-gray-200 hover:border-accent/50 transition-colors bg-white`}
      >
        {selected?.label ?? value}
      </button>
      {open && createPortal(
        <div
          ref={portalRef}
          className="fixed z-[9999] bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-y-auto dp-scroll"
          style={{ top: pos.top, left: pos.left, width: pos.width }}
        >
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onSelect(opt.value);
                setOpen(false);
              }}
              className={`w-full px-3 py-1.5 text-sm text-left hover:bg-accent/10 hover:text-accent transition-colors ${
                String(opt.value) === String(value) ? "bg-accent/10 text-accent font-medium" : "text-gray-700"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}

function usePickerOptions(value: string) {
  const { day, month, year, hours, minutes } = parseValue(value);
  const now = new Date();
  const currentYear = now.getFullYear();

  const dayOptions = Array.from({ length: getDaysInMonth(year, month) }, (_, i) => ({
    label: String(i + 1), value: i + 1,
  }));
  const monthOptions = MONTHS.map((name, i) => ({ label: name, value: i + 1 }));
  const yearOptions = Array.from({ length: 3 }, (_, i) => ({
    label: String(currentYear + i), value: currentYear + i,
  }));
  const hourOptions = Array.from({ length: 24 }, (_, i) => ({
    label: String(i).padStart(2, "0"), value: i,
  }));
  const minuteOptions = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => ({
    label: String(m).padStart(2, "0"), value: m,
  }));

  return { day, month, year, hours, minutes, dayOptions, monthOptions, yearOptions, hourOptions, minuteOptions };
}

// ─── DatePicker ────────────────────────────────────────────────────────────

interface DatePickerProps {
  value: string;
  onChange: (iso: string) => void;
  error?: string;
}

export function DatePicker({ value, onChange, error }: DatePickerProps) {
  const { day, month, year, hours, minutes, dayOptions, monthOptions, yearOptions } = usePickerOptions(value);

  const emitChange = useCallback(
    (d: number, m: number, y: number) => {
      const iso = toISO(d, m, y, hours, minutes);
      if (iso) onChange(iso);
    },
    [onChange, hours, minutes]
  );

  return (
    <div>

      <div className="flex items-center gap-1.5">
        <DropdownField label="День" value={day} options={dayOptions} onSelect={(v) => emitChange(Number(v), month, year)} width="w-12" />
        <DropdownField label="Месяц" value={month} options={monthOptions} onSelect={(v) => {
          const newMonth = Number(v);
          const maxDay = getDaysInMonth(year, newMonth);
          emitChange(Math.min(day, maxDay), newMonth, year);
        }} width="w-28" />
        <DropdownField label="Год" value={year} options={yearOptions} onSelect={(v) => emitChange(day, month, Number(v))} width="w-16" />
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

// ─── TimePicker ────────────────────────────────────────────────────────────

interface TimePickerProps {
  value: string;
  onChange: (iso: string) => void;
  error?: string;
}

export function TimePicker({ value, onChange, error }: TimePickerProps) {
  const { day, month, year, hours, minutes, hourOptions, minuteOptions } = usePickerOptions(value);

  const emitChange = useCallback(
    (h: number, min: number) => {
      const iso = toISO(day, month, year, h, min);
      if (iso) onChange(iso);
    },
    [onChange, day, month, year]
  );

  return (
    <div>

      <div className="flex items-center gap-1.5">
        <DropdownField label="Часы" value={hours} options={hourOptions} onSelect={(v) => emitChange(Number(v), minutes)} width="w-14" />
        <span className="text-gray-400 font-medium">:</span>
        <DropdownField label="Минуты" value={minutes} options={minuteOptions} onSelect={(v) => emitChange(hours, Number(v))} width="w-14" />
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

// ─── DateTimePicker (combined) ─────────────────────────────────────────────

interface DateTimePickerProps {
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  error?: string;
  className?: string;
}

function DateTimePicker({ value, onChange, min, max, error, className }: DateTimePickerProps) {
  const { day, month, year, hours, minutes, dayOptions, monthOptions, yearOptions, hourOptions, minuteOptions } = usePickerOptions(value);

  const emitChange = useCallback(
    (d: number, m: number, y: number, h: number, min: number) => {
      const iso = toISO(d, m, y, h, min);
      if (iso) onChange(iso);
    },
    [onChange]
  );

  return (
    <div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <DropdownField label="День" value={day} options={dayOptions} onSelect={(v) => emitChange(Number(v), month, year, hours, minutes)} width="w-12" />
        <DropdownField label="Месяц" value={month} options={monthOptions} onSelect={(v) => {
          const newMonth = Number(v);
          const maxDay = getDaysInMonth(year, newMonth);
          emitChange(Math.min(day, maxDay), newMonth, year, hours, minutes);
        }} width="w-20" />
        <DropdownField label="Год" value={year} options={yearOptions} onSelect={(v) => emitChange(day, month, Number(v), hours, minutes)} width="w-16" />
        <span className="text-gray-400 font-medium">:</span>
        <DropdownField label="Часы" value={hours} options={hourOptions} onSelect={(v) => emitChange(day, month, year, Number(v), minutes)} width="w-12" />
        <span className="text-gray-400 font-medium">:</span>
        <DropdownField label="Минуты" value={minutes} options={minuteOptions} onSelect={(v) => emitChange(day, month, year, hours, Number(v))} width="w-12" />
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

// ─── OrderDateTimePicker (all hours, 5-min steps) ──────────────────────────

interface OrderDateTimePickerProps {
  value: string;
  onChange: (iso: string) => void;
  error?: string;
}

export function OrderDateTimePicker({ value, onChange, error }: OrderDateTimePickerProps) {
  const { day, month, year, hours, minutes } = parseValue(value);

  const emitChange = useCallback(
    (d: number, m: number, y: number, h: number, min: number) => {
      const iso = toISO(d, m, y, h, min);
      if (iso) onChange(iso);
    },
    [onChange]
  );

  const now = new Date();
  const currentYear = now.getFullYear();

  const dayOptions = Array.from({ length: getDaysInMonth(year, month) }, (_, i) => ({
    label: String(i + 1), value: i + 1,
  }));
  const monthOptions = MONTHS.map((name, i) => ({ label: name, value: i + 1 }));
  const yearOptions = Array.from({ length: 3 }, (_, i) => ({
    label: String(currentYear + i), value: currentYear + i,
  }));
  const hourOptions = Array.from({ length: 24 }, (_, i) => ({
    label: String(i).padStart(2, "0"), value: i,
  }));
  const minuteOptions = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((m) => ({
    label: String(m).padStart(2, "0"), value: m,
  }));

  return (
    <div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <DropdownField label="День" value={day} options={dayOptions} onSelect={(v) => emitChange(Number(v), month, year, hours, minutes)} width="w-12" />
        <DropdownField label="Месяц" value={month} options={monthOptions} onSelect={(v) => {
          const newMonth = Number(v);
          const maxDay = getDaysInMonth(year, newMonth);
          emitChange(Math.min(day, maxDay), newMonth, year, hours, minutes);
        }} width="w-20" />
        <DropdownField label="Год" value={year} options={yearOptions} onSelect={(v) => emitChange(day, month, Number(v), hours, minutes)} width="w-16" />
        <span className="text-gray-400 font-medium">:</span>
        <DropdownField label="Часы" value={hours} options={hourOptions} onSelect={(v) => emitChange(day, month, year, Number(v), minutes)} width="w-12" />
        <span className="text-gray-400 font-medium">:</span>
        <DropdownField label="Минуты" value={minutes} options={minuteOptions} onSelect={(v) => emitChange(day, month, year, hours, Number(v))} width="w-12" />
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

// ─── CallbackDateTimePicker (working hours 09–18, 10-min steps) ─────────────

interface CallbackDateTimePickerProps {
  value: string;
  onChange: (iso: string) => void;
  error?: string;
}

export function CallbackDateTimePicker({ value, onChange, error }: CallbackDateTimePickerProps) {
  const { day, month, year, hours, minutes } = parseValue(value);

  const emitChange = useCallback(
    (d: number, m: number, y: number, h: number, min: number) => {
      const iso = toISO(d, m, y, h, min);
      if (iso) onChange(iso);
    },
    [onChange]
  );

  const now = new Date();
  const currentYear = now.getFullYear();

  const dayOptions = Array.from({ length: getDaysInMonth(year, month) }, (_, i) => ({
    label: String(i + 1), value: i + 1,
  }));
  const monthOptions = MONTHS.map((name, i) => ({ label: name, value: i + 1 }));
  const yearOptions = Array.from({ length: 3 }, (_, i) => ({
    label: String(currentYear + i), value: currentYear + i,
  }));
  // Working hours: 09–18
  const hourOptions = Array.from({ length: 10 }, (_, i) => ({
    label: String(i + 9).padStart(2, "0"), value: i + 9,
  }));
  // 10-minute steps
  const minuteOptions = [0, 10, 20, 30, 40, 50].map((m) => ({
    label: String(m).padStart(2, "0"), value: m,
  }));

  return (
    <div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <DropdownField label="День" value={day} options={dayOptions} onSelect={(v) => emitChange(Number(v), month, year, hours, minutes)} width="w-12" />
        <DropdownField label="Месяц" value={month} options={monthOptions} onSelect={(v) => {
          const newMonth = Number(v);
          const maxDay = getDaysInMonth(year, newMonth);
          emitChange(Math.min(day, maxDay), newMonth, year, hours, minutes);
        }} width="w-20" />
        <DropdownField label="Год" value={year} options={yearOptions} onSelect={(v) => emitChange(day, month, Number(v), hours, minutes)} width="w-16" />
        <span className="w-1" />
        <DropdownField label="Часы" value={hours} options={hourOptions} onSelect={(v) => emitChange(day, month, year, Number(v), minutes)} width="w-12" />
        <span className="text-gray-400 font-medium">:</span>
        <DropdownField label="Минуты" value={minutes} options={minuteOptions} onSelect={(v) => emitChange(day, month, year, hours, Number(v))} width="w-12" />
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
