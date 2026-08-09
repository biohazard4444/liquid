"use client";

import { useEffect } from "react";
import { PhoneCall, Mail, ArrowRight, MapPin, Clock, Headphones } from "lucide-react";
import { TelegramIcon } from "@/components/ui/TelegramIcon";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ScrollReveal, TextReveal } from "@/components/ui/scroll-reveal";
import { PHONE_RAW, PHONE_DISPLAY, CHANNEL_URL, EMAIL, SUPPORT_URL } from "@/constants/contacts";

const contacts = [
  {
    icon: <PhoneCall className="h-5 w-5" />,
    title: "Телефон",
    value: PHONE_DISPLAY,
    href: `tel:${PHONE_RAW}`,
    description: "Звоните, ответим сразу",
  },
  {
    icon: <TelegramIcon className="h-5 w-5" />,
    title: "Telegram",
    value: "@liquid_clean",
    href: CHANNEL_URL,
    description: "Наш канал",
  },
  {
    icon: <Mail className="h-5 w-5" />,
    title: "Почта",
    value: EMAIL,
    href: `mailto:${EMAIL}`,
    description: "Ответим в течение дня",
  },
  {
    icon: <Headphones className="h-5 w-5" />,
    title: "Тех поддержка",
    value: "@liquid_ops",
    href: SUPPORT_URL,
    description: "Помощь с заказом",
  },
];

// BLOCK-17: Клиент — страница контактов (телефон, Telegram, почта, карта)
export default function ContactPage() {
  useEffect(() => {
    document.title = "Контакты | LIQUID — клининг в Донецке";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", "Свяжитесь с клининговой компанией LIQUID в Донецке. Телефон, Telegram, email. Работаем ежедневно с 8:00 до 20:00. Закажите уборку онлайн.");
  }, []);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-surface pt-24 sm:pt-32 pb-16 sm:pb-24">
        <div className="mx-auto max-w-content px-4 sm:px-6 md:px-10">
          {/* Hero */}
          <ScrollReveal>
            <div className="text-center py-12 sm:py-20">
              <h1 className="mb-4 text-h2-responsive text-ink">
                <TextReveal>Контакты</TextReveal>
              </h1>
              <p className="mx-auto max-w-lg text-body text-ink-light">
                <TextReveal>Свяжитесь с нами любым удобным способом</TextReveal>
              </p>
            </div>
          </ScrollReveal>

          {/* Contact cards */}
          <ScrollReveal>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6">
              {contacts.map((contact) => (
                <div
                  key={contact.title}
                  className="rounded-2xl bg-white/50 backdrop-blur-md p-5 sm:p-6 transition-all duration-300 hover:shadow-[0_4px_16px_rgba(0,0,0,0.05)]"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-light text-accent">
                      {contact.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium text-ink">{contact.title}</h3>
                      {contact.href ? (
                        <a
                          href={contact.href}
                          target={contact.href.startsWith("http") ? "_blank" : undefined}
                          rel={contact.href.startsWith("http") ? "noopener noreferrer" : undefined}
                          className="text-sm text-accent hover:underline"
                        >
                          {contact.value}
                        </a>
                      ) : (
                        <p className="text-sm text-accent">{contact.value}</p>
                      )}
                      <p className="mt-1 text-xs text-ink-light">{contact.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollReveal>

          {/* City & Schedule */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-8 mb-16 text-sm text-ink-light">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-accent" />
              <span>Донецк</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-accent" />
              <span>с 8:00 до 20:00</span>
            </div>
          </div>

          {/* CTA */}
          <ScrollReveal>
            <div className="rounded-2xl sm:rounded-3xl bg-gray-200 p-8 sm:p-12 text-center">
              <h2 className="mb-3 text-h3 text-ink">Готовы заказать?</h2>
              <p className="mb-6 text-body text-ink-light">
                Рассчитайте стоимость за 30 секунд в калькуляторе
              </p>
              <a
                href="/checkout"
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-caption uppercase text-white shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
              >
                Перейти к калькулятору
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </ScrollReveal>
        </div>
      </main>
      <Footer />
    </>
  );
}
