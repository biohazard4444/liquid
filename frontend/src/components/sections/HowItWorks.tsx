"use client";

import { MessageSquare, Calculator, Sparkles, CheckCircle } from "lucide-react";
import { ScrollReveal, TextReveal } from "@/components/ui/scroll-reveal";

// BLOCK-02: Клиент — "Как мы работаем" (4 шага)
const steps = [
  {
    num: "01",
    icon: <MessageSquare className="h-6 w-6 stroke-[1.2]" />,
    title: "Оставляете заявку",
    description: "Через сайт, Telegram или по телефону",
  },
  {
    num: "02",
    icon: <Calculator className="h-6 w-6 stroke-[1.2]" />,
    title: "Рассчитываете стоимость",
    description: "Прозрачный расчёт за 30 секунд",
  },
  {
    num: "03",
    icon: <Sparkles className="h-6 w-6 stroke-[1.2]" />,
    title: "Выполняем уборку",
    description: "По согласованному чек-листу",
  },
  {
    num: "04",
    icon: <CheckCircle className="h-6 w-6 stroke-[1.2]" />,
    title: "Проверяете результат",
    description: "И оцениваете работу",
  },
];

export function HowItWorks() {
  return (
    <section className="bg-white py-12 sm:py-24 md:py-32">
      <div className="mx-auto max-w-content px-4 sm:px-6 md:px-10">
        <ScrollReveal>
          <p className="mb-3 text-center text-xs sm:text-caption uppercase tracking-widest text-ink-faint">
            <TextReveal>Как это работает</TextReveal>
          </p>
          <h2 className="mb-8 sm:mb-12 text-center text-h2-responsive text-ink">
            <TextReveal>Четыре простых шага</TextReveal>
          </h2>
        </ScrollReveal>

        {/* Mobile: centered row */}
        <div className="flex justify-center gap-3 sm:gap-4 md:hidden">
          {steps.map((step) => (
            <div key={step.num} className="flex flex-col items-center gap-5 shrink-0 w-[72px]">
              <div className="text-accent">
                {step.icon}
              </div>
              <span className="text-[10px] font-medium text-ink text-center leading-tight">{step.title}</span>
            </div>
          ))}
        </div>

        {/* Desktop: 4-column grid */}
        <div className="hidden md:grid md:grid-cols-4 md:gap-12">
          {steps.map((step) => (
            <div key={step.num} className="flex flex-col items-center text-center">
              <div className="mb-4 text-accent">
                {step.icon}
              </div>
              <h3 className="mb-2 text-body font-medium text-ink">{step.title}</h3>
              <p className="text-sm text-ink-light">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
