"use client";

import { useState, useRef, useEffect } from "react";
import { TEXT_PRIMARY, TEXT_PLACEHOLDER } from "@/constants/colors";

interface AdminPhoneInputProps {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  phoneRef?: React.MutableRefObject<string>;
}

export function AdminPhoneInput({ value, onChange, className, phoneRef }: AdminPhoneInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [digits, setDigits] = useState((value || "").replace(/\D/g, "").slice(0, 10));

  useEffect(() => {
    const d = (value || "").replace(/\D/g, "").slice(0, 10);
    setDigits(d);
    if (phoneRef) phoneRef.current = d;
  }, [value, phoneRef]);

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

  const example = "9491112233";
  const grayHint = (d: string) => {
    const ex = example.slice(d.length);
    let gray = "";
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
      const next = digits.slice(0, -1);
      setDigits(next);
      setCursor(next.length);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/\D/g, "");
    if (raw.startsWith("7")) raw = raw.slice(1);
    raw = raw.slice(0, 10);
    if (raw === digits) return;
    setDigits(raw);
    setCursor(raw.length);
  };

  const handleBlur = () => {
    if (phoneRef) phoneRef.current = digits;
    onChange(digits);
  };

  const filled = format(digits);
  const gray = grayHint(digits);

  return (
    <div className="relative">
      <span className="absolute inset-0 flex items-center pointer-events-none text-sm px-2.5 whitespace-pre" aria-hidden="true">
        <span style={{ color: TEXT_PRIMARY }}>{filled}</span>
        <span style={{ color: TEXT_PLACEHOLDER }}>{gray}</span>
      </span>
      <input
        ref={inputRef}
        type="tel"
        autoComplete="tel"
        value={filled + (digits.length < 10 ? " " : "")}
        onFocus={handleFocus}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onChange={handleChange}
        onBlur={handleBlur}
        className={`${className} text-transparent caret-black`}
      />
    </div>
  );
}
