"use client";

import { User } from "lucide-react";

interface InfoSectionProps {
  customerName: string;
  customerPhone: string;
  telegramUsername: string;
  customerEmail: string;
  fieldErrors: Record<string, string | null>;
  onNameBlur: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onTelegramBlur: (value: string) => void;
  onEmailBlur: (value: string) => void;
  clearFieldError: (field: string) => void;
  phoneRef: React.MutableRefObject<string>;
}

const fieldBase = "w-full rounded-lg px-2.5 py-1 text-sm outline-none transition-all duration-150 bg-transparent";
const fieldEdit = fieldBase + " border-none focus:bg-accent/10 focus:ring-1 focus:ring-accent/30";

export function InfoSection({
  customerName, customerPhone, telegramUsername, customerEmail,
  fieldErrors, onNameBlur, onPhoneChange, onTelegramBlur, onEmailBlur, clearFieldError, phoneRef
}: InfoSectionProps) {
  const AdminPhoneInput = require("@/components/ui/PhoneInput").AdminPhoneInput;

  return (
    <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
        <User className="h-3.5 w-3.5" /> Информация
      </h3>
      <div className="space-y-2.5">
        <div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 w-20 shrink-0">Имя *</span>
            <input defaultValue={customerName}
              onBlur={(e) => onNameBlur(e.target.value)}
              className={fieldEdit + " max-w-[240px] font-semibold" + (fieldErrors.name ? " !ring-red-300 !focus:ring-red-400" : "")} />
          </div>
          {fieldErrors.name && <p className="ml-20 mt-0.5 text-[11px] text-red-500">{fieldErrors.name}</p>}
        </div>
        <div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 w-20 shrink-0">Телефон *</span>
            <AdminPhoneInput value={customerPhone} onChange={onPhoneChange} phoneRef={phoneRef}
              className={fieldEdit + " max-w-[240px] font-semibold"} />
          </div>
          {fieldErrors.phone && <p className="ml-20 mt-0.5 text-[11px] text-red-500">{fieldErrors.phone}</p>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 w-20 shrink-0">Telegram</span>
          <input defaultValue={telegramUsername} onBlur={(e) => onTelegramBlur(e.target.value)}
            className={fieldEdit + " max-w-[240px]"}
            placeholder="@username" />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 w-20 shrink-0">Email</span>
          <input defaultValue={customerEmail} onBlur={(e) => onEmailBlur(e.target.value)}
            className={fieldEdit + " max-w-[240px]"}
            placeholder="Не указан" />
        </div>
      </div>
    </div>
  );
}
