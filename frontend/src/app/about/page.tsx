"use client";

import { useEffect } from "react";
import { ArrowRight, CircleDollarSign, ClipboardCheck, Shield, Clock, RotateCcw, Wrench, FlaskConical } from "lucide-react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ScrollReveal, TextReveal } from "@/components/ui/scroll-reveal";

const processItems = [
  {
    icon: <Wrench className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 stroke-[1.2]" />,
    title: "Профессиональное\nоборудование",
    description: "Мощные пылесосы, парогенераторы, моющие машины",
  },
  {
    icon: <FlaskConical className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 stroke-[1.2]" />,
    title: "Сертифицированные\nсредства",
    description: "Безопасные для детей, животных и аллергиков",
  },
  {
    icon: <ClipboardCheck className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 stroke-[1.2]" />,
    title: "Чек-лист для\nкаждой уборки",
    description: "Контрольный список из 30+ пунктов",
  },
  {
    icon: <RotateCcw className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 stroke-[1.2]" />,
    title: "Гарантия\nрезультата",
    description: "Если что-то упущено — доделаем бесплатно",
  },
];

const advantages = [
  {
    icon: <CircleDollarSign className="h-6 w-6 stroke-[1.2]" />,
    title: "Фиксированная стоимость",
    description: "Цена не изменится после начала работ",
  },
  {
    icon: <Shield className="h-6 w-6 stroke-[1.2]" />,
    title: "Страхование имущества",
    description: "Ваше имущество защищено на время уборки",
  },
  {
    icon: <Clock className="h-6 w-6 stroke-[1.2]" />,
    title: "Точное время",
    description: "Приедем в назначенное окно без опозданий",
  },
];

export default function AboutPage() {
  useEffect(() => {
    document.title = "О компании LIQUID — клининг в Донецке";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", "Клининговая компания LIQUID в Донецке. Работаем по чек-листу, страхуем имущество, гарантируем результат. Фиксированная стоимость, фотоотчёт после каждой уборки.");
  }, []);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-surface pt-24 sm:pt-32">
        <div className="mx-auto max-w-content px-4 sm:px-6 md:px-10">
          {/* BLOCK-19: Hero "О компании" */}
          {/* Hero */}
          <section className="flex flex-col gap-6 py-12 sm:py-16 md:flex-row md:items-center md:gap-16">
            <div className="flex flex-1 flex-col gap-6">
              <h1 className="text-[1.5rem] font-light leading-tight text-ink sm:text-[1.75rem] md:text-[3.5rem]">
                Пространство, в котором хочется жить
              </h1>
              <p className="max-w-lg text-body-lg text-ink-light">
                Мы не просто убираем, мы возвращаем ощущение свежести и порядка. Liquid
                — это клининг нового уровня для тех, кто ценит чистоту и своё время.
              </p>
            </div>
          </section>

          {/* BLOCK-20: Как мы работаем — 4 шага */}
          {/* Как мы работаем */}
          <section className="py-8 sm:py-16">
            <ScrollReveal>
              <p className="mb-2 sm:mb-3 text-center text-xs sm:text-caption uppercase text-ink-faint">
                <TextReveal>Доверие</TextReveal>
              </p>
              <h2 className="mb-4 sm:mb-12 text-center text-lg sm:text-h2-responsive text-ink">
                <TextReveal>Как мы работаем</TextReveal>
              </h2>
            </ScrollReveal>
            <div className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-4">
              {processItems.map((item) => (
                <div
                  key={item.title}
                  className="group flex flex-col items-center gap-3 sm:gap-5 rounded-xl sm:rounded-2xl border-0 sm:bg-white px-3 py-4 sm:px-5 sm:py-8 text-center transition-all duration-300 hover:border-gray-300 hover:shadow-[0_4px_16px_rgba(0,0,0,0.05)] h-full"
                >
                  <div className="flex h-12 w-12 sm:h-14 sm:w-14 md:h-16 md:w-16 items-center justify-center text-accent">
                    {item.icon}
                  </div>
                  <h3 className="text-xs sm:text-sm font-medium text-ink leading-tight h-[2.5rem] flex items-center justify-center whitespace-pre-line">{item.title}</h3>
                  <p className="text-[10px] sm:text-xs text-ink-light leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* BLOCK-21: Почему выбирают Liquid — 3 преимущества */}
          {/* Почему выбирают Liquid */}
          <section className="py-8 sm:py-16">
            <ScrollReveal>
              <p className="mb-2 sm:mb-3 text-center text-xs sm:text-caption uppercase text-ink-faint">
                <TextReveal>Преимущества</TextReveal>
              </p>
              <h2 className="mb-4 sm:mb-12 text-center text-lg sm:text-h2-responsive text-ink">
                <TextReveal>Почему выбирают Liquid</TextReveal>
              </h2>
            </ScrollReveal>
            <div className="grid grid-cols-1 gap-2 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3 items-stretch">
              {advantages.map((item) => (
                <div
                  key={item.title}
                  className="flex items-center gap-3 sm:gap-4 rounded-xl sm:rounded-2xl bg-white p-3 sm:p-6 transition-all duration-300 hover:border-accent hover:shadow-card-hover"
                >
                  <div className="flex h-8 w-8 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-full bg-accent-light text-accent">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-body font-medium text-ink">{item.title}</h3>
                    <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-ink-light">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* BLOCK-22: CTA "Готовы попробовать?" */}
          {/* CTA */}
          <section className="pb-24 text-center">
            <h2 className="mb-4 text-h3 text-ink">Готовы попробовать?</h2>
            <p className="mb-6 text-body text-ink-light">
              Рассчитайте стоимость уборки за 30 секунд
            </p>
            <Link
              href="/checkout"
              className="inline-flex items-center gap-2 rounded-full bg-accent px-8 py-3 text-caption uppercase text-white  shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
            >
              Перейти к калькулятору
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
