"use client";

import { FileText } from "lucide-react";
import { serviceNames, additionalServiceNames } from "@/constants/calculator-data";
import { DatePicker, TimePicker } from "@/components/ui/DateTimePicker";

interface DetailsSectionProps {
  propertyType: string;
  serviceSlug: string;
  areaValue: string;
  addons: Record<string, number>;
  addressLine1: string;
  scheduledStart: string;
  comment: string;
  fieldErrors: Record<string, string | null>;
  onPropertyTypeChange: (value: string) => void;
  onServiceSlugChange: (value: string) => void;
  onAreaValueBlur: (value: string) => void;
  onAddonsChange: (slug: string, qty: number) => void;
  onAddressBlur: (value: string) => void;
  onScheduledStartChange: (value: string) => void;
  onCommentChange: (value: string) => void;
  clearFieldError: (field: string) => void;
  hasUserEditedRef: React.MutableRefObject<boolean>;
}

const fieldBase = "w-full rounded-lg px-2.5 py-1 text-sm outline-none transition-all duration-150 bg-transparent";
const fieldEdit = fieldBase + " border-none focus:bg-accent/10 focus:ring-1 focus:ring-accent/30";
const fieldEditSelect = fieldEdit + " appearance-none cursor-pointer";

export function DetailsSection({
  propertyType, serviceSlug, areaValue, addons, addressLine1, scheduledStart, comment,
  fieldErrors, onPropertyTypeChange, onServiceSlugChange, onAreaValueBlur, onAddonsChange,
  onAddressBlur, onScheduledStartChange, onCommentChange, clearFieldError, hasUserEditedRef
}: DetailsSectionProps) {
  const addonOptions = Object.entries(additionalServiceNames);

  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
        <FileText className="h-3.5 w-3.5" /> Заказ
      </h3>
      <div className="space-y-2.5">
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 w-20 shrink-0">Тип объекта</span>
          <select value={propertyType || ""} onChange={(e) => onPropertyTypeChange(e.target.value)}
            className={fieldEditSelect + " max-w-[240px]"}>
            <option value="">—</option>
            <option value="Квартира">Квартира</option>
            <option value="Дом">Дом</option>
            <option value="Коммерция">Коммерция</option>
          </select>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 w-20 shrink-0">Услуга</span>
          <select defaultValue={serviceSlug} onChange={(e) => { onServiceSlugChange(e.target.value); hasUserEditedRef.current = true; }}
            className={fieldEditSelect + " max-w-[240px]"}>
            {Object.entries(serviceNames).map(([slug, name]) => <option key={slug} value={slug}>{name}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 w-20 shrink-0">Площадь</span>
          <input type="number" defaultValue={areaValue} onBlur={(e) => { onAreaValueBlur(e.target.value); hasUserEditedRef.current = true; }}
            className={fieldEdit + " w-24"} placeholder="0" />
        </div>
        <div className="flex items-start gap-3">
          <span className="text-xs text-gray-400 w-20 shrink-0 mt-0.5">Доп.</span>
          <div className="max-w-[240px] space-y-1.5">
            {addonOptions.map(([slug, name]) => (
              <div key={slug} className="flex items-center gap-2">
                <label className="flex items-center gap-2 text-xs min-w-0 flex-1 text-gray-700 cursor-pointer">
                  <input type="checkbox" defaultChecked={(addons[slug] ?? 0) > 0}
                    onChange={(e) => { onAddonsChange(slug, e.target.checked ? 1 : 0); hasUserEditedRef.current = true; }}
                    className="rounded border-gray-300 text-accent focus:ring-accent" />
                  <span className="truncate">{name}</span>
                </label>
                {(addons[slug] ?? 0) > 0 && (
                  <input type="number" inputMode="numeric"
                    defaultValue={addons[slug] ?? 1} min={1} max={999}
                    onBlur={(e) => {
                      const raw = e.target.value.replace(/[^\d]/g, "");
                      const val = Math.max(1, Math.min(Number(raw) || 1, 999));
                      onAddonsChange(slug, val);
                    }}
                    className="w-8 h-6 text-center text-sm font-medium text-accent bg-transparent outline-none border-0"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 w-20 shrink-0">Адрес *</span>
            <input defaultValue={addressLine1}
              onBlur={(e) => { onAddressBlur(e.target.value); clearFieldError("address"); }}
              className={fieldEdit + (fieldErrors.address ? " !ring-red-300 !focus:ring-red-400" : "")}
              placeholder="Улица, дом, квартира" />
          </div>
          {fieldErrors.address && <p className="ml-20 mt-0.5 text-[11px] text-red-500">{fieldErrors.address}</p>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 w-20 shrink-0">Дата</span>
          <div className="flex-1 max-w-[240px]">
            <DatePicker value={scheduledStart} onChange={onScheduledStartChange} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 w-20 shrink-0">Время</span>
          <div className="flex-1 max-w-[240px]">
            <TimePicker value={scheduledStart} onChange={onScheduledStartChange} />
          </div>
        </div>
        <div className="flex items-start gap-3">
          <span className="text-xs text-gray-400 w-20 shrink-0 mt-0.5">Коммент.</span>
          <CommentField value={comment} onChange={onCommentChange} />
        </div>
      </div>
    </div>
  );
}

function CommentField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const fieldEditTextarea = "w-full rounded-lg px-2.5 py-1 text-sm outline-none transition-all duration-150 bg-transparent border-none focus:bg-accent/10 focus:ring-1 focus:ring-accent/30 resize-none";

  return (
    <textarea defaultValue={value} onBlur={(e) => onChange(e.target.value)}
      rows={3} placeholder="Комментарий..."
      className={fieldEditTextarea + " w-full max-w-[280px]"}
      style={{ scrollBehavior: "smooth", overflowY: "auto" }} />
  );
}
