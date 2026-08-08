"use client";

import { PhoneCall, ArrowRight } from "lucide-react";
import { TelegramIcon } from "@/components/ui/TelegramIcon";
import { ScrollReveal, TextReveal } from "@/components/ui/scroll-reveal";
import { PHONE_RAW, PHONE_DISPLAY, CHANNEL_URL } from "@/constants/contacts";

// BLOCK-06: Клиент — CTA "Готовы заказать?" (телефон + Telegram + кнопка)
export function ContactCTA() {
  return (
    <section id="contact" className="bg-surface py-16 sm:py-24 md:py-32">
      <div className="mx-auto max-w-content px-4 sm:px-6 md:px-10">
        <ScrollReveal>
          <div className="flex flex-col items-center gap-8 text-center">
            <p className="text-caption uppercase text-ink-faint">
              <TextReveal>Связаться с нами</TextReveal>
            </p>
            <h2 className="text-h2-responsive text-ink">
              <TextReveal>Готовы заказать?</TextReveal>
            </h2>
            <p className="max-w-md text-body text-ink-light">
              <TextReveal>Оставьте заявку — перезвоним в течение 15 минут</TextReveal>
            </p>

            {/* Mobile: contact buttons + CTA close together */}
            <div className="flex flex-col items-center gap-3 w-full md:hidden">
              <div className="flex justify-center gap-2">
                <a
                  href={`tel:${PHONE_RAW}`}
                  className="group inline-flex items-center justify-center gap-1 rounded-full bg-white px-3 py-1.5 text-[10px] text-ink-light transition-all duration-200 hover:bg-gray-50 hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] active:scale-95 whitespace-nowrap"
                >
                  <PhoneCall className="h-3 w-3 shrink-0 text-ink-light" />
                  {PHONE_DISPLAY}
                </a>
                <a
                  href={CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center justify-center gap-1 rounded-full bg-white px-3 py-1.5 text-[10px] text-ink-light transition-all duration-200 hover:bg-gray-50 hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] active:scale-95 whitespace-nowrap"
                >
                  <TelegramIcon className="h-3 w-3 shrink-0 text-ink-light" />
                  @liquid_service
                </a>
              </div>
              <a
                href="/checkout"
                className="group inline-flex w-fit items-center gap-2 rounded-full bg-accent px-5 py-2 text-xs uppercase text-white shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 ease-in-out hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
              >
                Заказать уборку
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </a>
            </div>

            {/* Desktop: original layout */}
            <div className="hidden md:flex flex-col items-center gap-4">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={`tel:${PHONE_RAW}`}
                  className="group touch-target inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm text-ink-light transition-all duration-200 hover:bg-gray-50 hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] active:scale-95"
                >
                  <PhoneCall className="h-4 w-4 text-ink-light" />
                  {PHONE_DISPLAY}
                </a>
                <a
                  href={CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group touch-target inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm text-ink-light transition-all duration-200 hover:bg-gray-50 hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] active:scale-95"
                >
                  <TelegramIcon className="h-4 w-4 text-ink-light" />
                  @liquid_service
                </a>
              </div>
              <a
                href="/checkout"
                className="group inline-flex w-fit items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-caption uppercase text-white shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 ease-in-out hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
              >
                Заказать уборку
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
