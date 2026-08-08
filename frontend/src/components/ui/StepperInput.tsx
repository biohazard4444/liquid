"use client";

import { useState, useEffect, useRef } from "react";

export function StepperInput({
  value,
  max,
  onChange,
}: {
  value: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const [local, setLocal] = useState(String(value));
  const focused = useRef(false);

  // Sync from parent only when not focused
  useEffect(() => {
    if (!focused.current) setLocal(String(value));
  }, [value]);

  return (
    <input
      type="text"
      inputMode="numeric"
      value={local}
      onFocus={() => {
        focused.current = true;
      }}
      onClick={(e) => (e.target as HTMLInputElement).select()}
      onChange={(e) => {
        const raw = e.target.value.replace(/\D/g, "");
        const val = parseInt(raw, 10);
        if (isNaN(val) || val < 1) {
          setLocal(raw);
          return;
        }
        const clamped = Math.min(val, max);
        setLocal(String(clamped));
        onChange(clamped);
      }}
      onBlur={() => {
        focused.current = false;
        const val = parseInt(local, 10);
        if (isNaN(val) || val < 1) {
          setLocal("1");
          onChange(1);
        } else if (val > max) {
          setLocal(String(max));
          onChange(max);
        }
      }}
      className="stepper-input w-8 h-6 flex items-center justify-center text-center text-sm font-medium text-accent bg-transparent outline-none border-0 ring-0 focus:outline-none focus:ring-0 focus:border-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
    />
  );
}
