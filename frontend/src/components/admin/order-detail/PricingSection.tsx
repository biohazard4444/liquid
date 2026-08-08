"use client";

import { useRef, useEffect } from "react";
import { DollarSign } from "lucide-react";
import { MIN_PRICE } from "@/constants/calculator-data";
import { roundPrice } from "@/lib/calculator-utils";

interface PricingSectionProps {
  quotedPrice: string;
  orderQuotedPrice: string | null;
  calculatedPrice: number;
  discountPercent: number | null;
  discountAmount: number | null;
  discountSign: -1 | 1;
  priceFocused: boolean;
  onQuotedPriceChange: (value: string) => void;
  onManualPriceSet: () => void;
  onDiscountChange: (percent: number | null, amount: number | null, sign: -1 | 1) => void;
}

export function PricingSection({
  quotedPrice, orderQuotedPrice, calculatedPrice, discountPercent, discountAmount, discountSign,
  priceFocused, onQuotedPriceChange, onManualPriceSet, onDiscountChange
}: PricingSectionProps) {
  const priceInputRef = useRef<HTMLInputElement>(null);
  const discountPercentRef = useRef<HTMLInputElement>(null);
  const discountAmountRef = useRef<HTMLInputElement>(null);

  const hasValue = orderQuotedPrice != null && orderQuotedPrice !== "";

  useEffect(() => {
    if (discountPercentRef.current && document.activeElement !== discountPercentRef.current) {
      discountPercentRef.current.value = discountPercent != null ? String(Math.abs(discountPercent)) : "";
    }
  }, [discountPercent]);

  useEffect(() => {
    if (discountAmountRef.current && document.activeElement !== discountAmountRef.current) {
      discountAmountRef.current.value = discountAmount != null ? String(Math.abs(discountAmount)) : "";
    }
  }, [discountAmount]);

  const handlePriceBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d]/g, "");
    const num = Number(raw);
    if (num > 0) {
      const rounded = Math.max(roundPrice(num), MIN_PRICE);
      onQuotedPriceChange(String(rounded));
      onManualPriceSet();
      if (calculatedPrice > 0 && rounded !== calculatedPrice) {
        const diff = rounded - calculatedPrice;
        onDiscountChange(Math.round(diff / calculatedPrice * 100), diff, diff > 0 ? 1 : -1);
      } else {
        onDiscountChange(null, null, discountSign);
      }
    } else {
      onQuotedPriceChange(String(calculatedPrice || ""));
    }
  };

  const handlePercentBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d]/g, "");
    if (raw === "") { onDiscountChange(null, null, -1); return; }
    const val = Number(raw);
    const rounded = roundPrice(calculatedPrice * (1 + discountSign * val / 100));
    const newPrice = Math.max(rounded, MIN_PRICE);
    onDiscountChange(val * discountSign, newPrice - calculatedPrice, discountSign);
  };

  const handleAmountBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d]/g, "");
    if (raw === "") { onDiscountChange(null, null, -1); return; }
    const val = Number(raw);
    const newPrice = Math.max(roundPrice(calculatedPrice + val * discountSign), MIN_PRICE);
    onDiscountChange(Math.round((newPrice - calculatedPrice) / calculatedPrice * 100), val * discountSign, discountSign);
  };

  const toggleSign = () => {
    const newSign = discountSign === -1 ? 1 : -1;
    if (discountPercent != null) {
      const val = Math.abs(discountPercent);
      const rounded = roundPrice(calculatedPrice * (1 + newSign * val / 100));
      const newPrice = Math.max(rounded, MIN_PRICE);
      onDiscountChange(Math.round((newPrice - calculatedPrice) / calculatedPrice * 100), newPrice - calculatedPrice, newSign);
    } else if (discountAmount != null) {
      const val = Math.abs(discountAmount);
      const newPrice = Math.max(roundPrice(calculatedPrice + val * newSign), MIN_PRICE);
      onDiscountChange(Math.round((newPrice - calculatedPrice) / calculatedPrice * 100), newPrice - calculatedPrice, newSign);
    }
  };

  if (!hasValue) return null;

  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
        <DollarSign className="h-3.5 w-3.5" /> Сумма
      </h3>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-400">Итого</span>
          <div className="flex items-center">
            <div className="relative w-28">
              <span className="price-display absolute inset-0 text-lg font-bold text-gray-900 px-2 py-0.5 text-right border border-transparent rounded-lg pointer-events-none whitespace-nowrap overflow-hidden">
                {Number(quotedPrice || orderQuotedPrice || 0).toLocaleString("ru-RU")}
              </span>
              <input
                ref={priceInputRef}
                type="text"
                inputMode="numeric"
                defaultValue={String(quotedPrice || "")}
                onFocus={() => priceInputRef.current?.select()}
                onBlur={handlePriceBlur}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^\d]/g, "");
                  if (priceInputRef.current) priceInputRef.current.value = raw;
                  const displayEl = priceInputRef.current?.parentElement?.querySelector(".price-display") as HTMLElement;
                  if (displayEl) displayEl.textContent = Number(raw || 0).toLocaleString("ru-RU");
                }}
                className="w-full text-right text-lg font-bold text-transparent caret-gray-900 rounded-lg border border-transparent px-2 py-0.5 outline-none focus:border-accent focus:ring-1 focus:ring-inset focus:ring-accent bg-transparent relative z-10"
                placeholder="0"
              />
            </div>
            <span className="text-lg font-bold text-gray-900 select-none -ml-0.5">₽</span>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 border border-gray-100">
          <span className="text-[11px] text-gray-400">
            {discountSign > 0 ? "Наценка" : "Скидка"}
          </span>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <button type="button" onClick={toggleSign}
                className={`w-5 h-5 rounded text-[11px] font-bold flex items-center justify-center transition-colors ${
                  discountSign > 0 ? "bg-green-100 text-green-600 hover:bg-green-200" : "bg-red-100 text-red-500 hover:bg-red-200"
                }`}>
                {discountSign > 0 ? "+" : "−"}
              </button>
              <input ref={discountPercentRef} type="text" inputMode="numeric"
                defaultValue={discountPercent != null ? String(Math.abs(discountPercent)) : ""}
                onFocus={() => {
                  const raw = discountPercent != null ? String(Math.abs(discountPercent)) : "";
                  if (discountPercentRef.current) { discountPercentRef.current.value = raw; discountPercentRef.current.select(); }
                }}
                onBlur={handlePercentBlur}
                onChange={(e) => { if (discountPercentRef.current) discountPercentRef.current.value = e.target.value.replace(/[^\d]/g, ""); }}
                className="w-10 text-center text-[11px] rounded border px-1 py-0.5 bg-transparent outline-none border-gray-200 focus:border-accent"
                placeholder="0" />
              <span className="text-[11px] text-gray-400">%</span>
            </div>
            <span className="text-[11px] text-gray-300">·</span>
            <div className="flex items-center gap-1">
              <input ref={discountAmountRef} type="text" inputMode="numeric"
                defaultValue={discountAmount != null ? String(Math.abs(discountAmount)) : ""}
                onFocus={() => {
                  const raw = discountAmount != null ? String(Math.abs(discountAmount)) : "";
                  if (discountAmountRef.current) { discountAmountRef.current.value = raw; discountAmountRef.current.select(); }
                }}
                onBlur={handleAmountBlur}
                onChange={(e) => { if (discountAmountRef.current) discountAmountRef.current.value = e.target.value.replace(/[^\d]/g, ""); }}
                className="w-14 text-center text-[11px] rounded border px-1 py-0.5 bg-transparent outline-none border-gray-200 focus:border-accent"
                placeholder="0" />
              <span className="text-[11px] text-gray-400">₽</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
