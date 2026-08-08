import Image from "next/image";
import { PhoneCall, Mail } from "lucide-react";
import { TelegramIcon } from "@/components/ui/TelegramIcon";
import { PHONE_RAW, PHONE_DISPLAY, CHANNEL_URL, EMAIL } from "@/constants/contacts";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-muted bg-surface">
      {/* Mobile: compact 2-line layout */}
      <div className="mx-auto flex max-w-content items-center justify-between px-4 py-3 md:hidden">
        <div className="flex items-center gap-1">
          <Image src="/logo.svg" alt="LIQUID" width={64} height={16} className="h-4 w-auto" />
          <span className="text-[10px] text-ink-faint">&copy; 2026</span>
        </div>
        <div className="flex items-center gap-4">
          <a href={`tel:${PHONE_RAW}`} className="text-ink-light transition-colors hover:text-ink">
            <PhoneCall className="h-4 w-4" />
          </a>
          <a href={CHANNEL_URL} className="text-ink-light transition-colors hover:text-ink">
            <TelegramIcon className="h-4 w-4" />
          </a>
          <a href={`mailto:${EMAIL}`} className="text-ink-light transition-colors hover:text-ink">
            <Mail className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Desktop: full layout */}
      <div className="mx-auto hidden max-w-content items-center justify-between px-4 py-0 sm:px-6 md:flex md:px-10">
        <div className="flex items-center">
          <Image src="/logo.svg" alt="LIQUID" width={80} height={20} className="h-5 w-auto" />
        </div>
        <div className="flex items-center gap-8 text-sm text-ink-light">
          <a href={`tel:${PHONE_RAW}`} className="touch-target flex items-center gap-2 transition-colors hover:text-ink">
            <PhoneCall className="h-3.5 w-3.5" />{PHONE_DISPLAY}
          </a>
          <a href={CHANNEL_URL} className="touch-target flex items-center gap-2 transition-colors hover:text-ink">
            <TelegramIcon className="h-3.5 w-3.5" />@liquid_service
          </a>
          <a href={`mailto:${EMAIL}`} className="touch-target flex items-center gap-2 transition-colors hover:text-ink">
            <Mail className="h-3.5 w-3.5" />{EMAIL}
          </a>
        </div>
        <p className="text-xs text-ink-faint">&copy; 2026 LIQUID — Клининг-сервис, Донецк</p>
      </div>
    </footer>
  );
}
