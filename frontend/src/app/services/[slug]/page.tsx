"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, CheckCircle } from "lucide-react";
import { getService } from "@/lib/api/services";
import type { Service } from "@/lib/types/service";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

// BLOCK-16: Клиент — детальная страница услуги (slug)
export default function ServiceDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    getService(slug)
      .then(setService)
      .catch(() => setError("Услуга не найдена"))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleBook = () => {
    window.location.href = `/checkout?service=${slug}`;
  };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-surface pt-28">
        <div className="mx-auto max-w-content px-4 sm:px-6 md:px-10">
          {/* Back link */}
          <Link
            href="/#services"
            className="mb-8 inline-flex items-center gap-2 text-sm text-ink-light transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Назад к услугам
          </Link>

          {loading ? (
            <div className="flex items-center justify-center py-32">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-accent" />
            </div>
          ) : error || !service ? (
            <div className="flex flex-col items-center gap-4 py-32">
              <p className="text-body text-ink-light">{error || "Услуга не найдена"}</p>
              <Link
                href="/#services"
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-caption uppercase text-white  shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
              >
                Вернуться к услугам
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-12 pb-24">
              {/* Hero */}
              <section className="flex flex-col gap-6 py-12 md:flex-row md:items-center md:gap-16">
                <div className="flex flex-1 flex-col gap-6">
                  <h1 className="text-[1.5rem] font-light leading-tight text-ink sm:text-[1.75rem] md:text-[3.5rem]">
                    {service.title}
                  </h1>
                  <p className="max-w-md text-body-lg text-ink-light">{service.summary}</p>
                  {service.description && (
                    <p className="max-w-lg text-body text-ink-light">{service.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-6">
                    <div className="flex items-center gap-2 text-2xl font-light text-accent">
                      от { Number(service.basePrice).toLocaleString("ru-RU")} {service.currency}
                    </div>
                    {service.durationMinutes && (
                      <div className="flex items-center gap-2 text-sm text-ink-light">
                        <Clock className="h-4 w-4" />
                        {service.durationMinutes} мин
                      </div>
                    )}
                  </div>
                  <button
                    onClick={handleBook}
                    className="group mt-2 inline-flex w-fit items-center gap-3 rounded-full bg-accent px-6 py-3 text-caption uppercase text-white  shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
                  >
                    Заказать
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </button>
                </div>
              </section>

              {/* Pricing Tiers */}
              {service.tiers.length > 0 && (
                <section>
                  <h2 className="mb-8 text-h2 text-ink">Тарифы</h2>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    {service.tiers.map((tier) => (
                      <div
                        key={tier.id}
                        className="flex flex-col rounded-2xl border border-muted bg-white p-6 transition-all duration-300 hover:border-accent hover:shadow-card-hover"
                      >
                        <h3 className="mb-2 text-xl font-light text-ink">{tier.label}</h3>
                        {tier.description && (
                          <p className="mb-4 text-sm text-ink-light">{tier.description}</p>
                        )}
                        <div className="mt-auto">
                          <p className="text-2xl font-light text-accent">
                            {Number(tier.price).toLocaleString("ru-RU")} {service.currency}
                          </p>
                          <p className="text-xs text-ink-faint">/ {tier.unit}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* CTA */}
              <section className="rounded-2xl bg-white p-5 text-center sm:p-8">
                <h2 className="mb-4 text-h3 text-ink">Готовы заказать?</h2>
                <p className="mb-6 text-body text-ink-light">
                  Рассчитайте стоимость уборки в калькуляторе
                </p>
                <button
                  onClick={handleBook}
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-8 py-3 text-caption uppercase text-white  shadow-[0_4px_16px_rgba(111,182,237,0.4)] transition-all duration-200 hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
                >
                  Перейти к калькулятору
                  <ArrowRight className="h-4 w-4" />
                </button>
              </section>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
