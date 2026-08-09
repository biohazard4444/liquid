"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Check } from "lucide-react";
import { services as mainServices, additionalServicesData as additionalServices, plans } from "@/constants/services";

export default function ServicesPage() {
  useEffect(() => {
    document.title = "Услуги клининга в Донецке | LIQUID";
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", "Поддерживающая уборка от 149₽/м², генеральная от 229₽/м², уборка после ремонта от 279₽/м². Дополнительно: мойка окон, холодильника, СВЧ. Закажите клининг в Донецке.");
  }, []);

  return (
    <>
      <Header />
      <main className="min-h-screen bg-surface pt-24 sm:pt-32 pb-8 sm:pb-16">
        <div className="mx-auto max-w-content px-4 sm:px-6 md:px-10">
          {/* BLOCK-12: Hero страницы услуг */}
          {/* Hero */}
          <div className="py-10 sm:py-16 text-center animate-fade-in-up">
            <h1 className="mb-4 text-h2-responsive text-ink">
              Услуги
            </h1>
            <p className="mx-auto max-w-2xl text-body text-ink-light">
              От регулярной поддержки чистоты до генеральной уборки после ремонта
            </p>
          </div>

          {/* BLOCK-13: Основные услуги — 3 карточки */}
          {/* Main Services */}
          <div className="flex flex-col gap-12">
            {mainServices.map((service, i) => (
              <div key={service.slug} className={`rounded-2xl sm:rounded-3xl border-0 sm:bg-white/50 p-4 sm:p-8 md:p-10 backdrop-blur-md animate-fade-in-up animate-delay-${(i + 1) * 100}`}>
                <div className="flex flex-col gap-6 lg:flex-row lg:gap-12 lg:items-stretch">
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="mb-3 flex items-baseline justify-between gap-3">
                        <h2 className="text-h3 text-ink">{service.title}</h2>
                        <span className="shrink-0 inline-flex rounded-full bg-accent-light px-3 py-1 text-xs font-medium text-accent leading-none">
                          {service.price}
                        </span>
                      </div>
                      <p className="mb-4 text-body text-ink-light sm:hidden">{service.descriptionShort}</p>
                      <p className="mb-4 text-body text-ink-light hidden sm:block">{service.description}</p>
                    </div>
                    <p className="text-sm text-ink-faint">
                      <span className="font-medium text-ink">Когда нужно:</span> {service.when}
                    </p>
                  </div>
                  <div className="flex-1">
                    <h3 className="mb-3 text-caption uppercase text-ink-faint">Что входит</h3>
                    {(() => {
                      const plan = plans.find(p => service.title.toLowerCase().includes(p.name.toLowerCase()));
                      const parentPlan = plan?.extends ? plans.find(p => p.id === plan.extends) : null;
                      const parentItems = parentPlan?.includes ?? [];
                      const delta = parentItems.length > 0
                        ? service.features.filter(f => !parentItems.includes(f))
                        : service.features;
                      return (
                        <div className="flex flex-col gap-2.5">
                          {plan?.parentLabel && (
                            <div className="flex items-start gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={2.5} /><span className="text-sm text-ink-light">Всё из {plan.parentLabel} уборки</span></div>
                          )}
                          {delta.map((feature) => (
                            <div key={feature} className="flex items-start gap-2.5">
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={2.5} />
                              <span className="text-sm text-ink-light">{feature}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* BLOCK-14: Доп. услуги — сетка карточек */}
          {/* Additional Services */}
          <div className="mt-16 animate-fade-in-up animate-delay-400">
            <h2 className="mb-8 text-center text-h3 text-ink">
              Дополнительные услуги
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {additionalServices.map((svc) => (
                <div
                  key={svc.title}
                  className="rounded-2xl border-0 sm:bg-white/50 p-5 backdrop-blur-md transition-all hover:shadow-md"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-medium text-ink">{svc.title}</h3>
                    <span className="text-xs font-medium text-accent">{svc.price}</span>
                  </div>
                  <p className="text-xs text-ink-light">{svc.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* BLOCK-15: CTA "Готовы заказать?" */}
          {/* CTA */}
          <div className="mt-12 sm:mt-16 rounded-2xl sm:rounded-3xl bg-gray-200 p-4 sm:p-8 md:p-12 text-center animate-fade-in-up animate-delay-500">
              <h2 className="mb-3 text-h3 text-ink">Готовы заказать?</h2>
              <p className="mb-6 text-body text-ink-light">
                Рассчитайте стоимость за 30 секунд в калькуляторе
              </p>
              <Link
                href="/checkout"
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-2.5 text-caption uppercase text-white  shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
              >
                Перейти к калькулятору
              </Link>
            </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
