"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Home, Building2, Check, ChevronDown } from "lucide-react";
import { ScrollReveal, TextReveal } from "@/components/ui/scroll-reveal";
import { services, baseIncludes, deepIncludes, postRenovationIncludes } from "@/constants/services";
import { useServicesContext } from "@/components/layout/ServicesProvider";

const iconMap: Record<string, React.ReactNode> = {
  Sparkles: <Sparkles className="h-6 w-6 stroke-[1.2]" />,
  Home: <Home className="h-6 w-6 stroke-[1.2]" />,
  Building: <Building2 className="h-6 w-6 stroke-[1.2]" />,
};

const allFeatures: Record<string, string[]> = {
  "standard-cleaning": baseIncludes,
  "deep-cleaning": deepIncludes,
  "post-renovation": postRenovationIncludes,
};

const mobileFeatures: Record<string, string[]> = {
  "standard-cleaning": baseIncludes,
  "deep-cleaning": [
    "Всё из поддерживающей уборки",
    "Уборка верхних поверхностей и шкафов",
    "Чистка плинтусов, радиаторов и труднодоступных мест",
    "Глубокая очистка кухни (жир, фасады, техника изнутри)",
    "Удаление налёта в санузле и чистка швов",
    "Мытьё стеклянных поверхностей и светильников",
  ],
  "post-renovation": [
    "Всё из генеральной уборки",
    "Удаление строительной пыли со всех поверхностей",
    "Очистка от следов краски, клея, затирки",
    "Мытьё окон, рам и подоконников",
    "Глубокая очистка полов от строительных смесей",
    "Очистка вентиляции и осветительных приборов",
  ],
};

export function Services() {
  const [expanded, setExpanded] = useState(false);
  const { getAreaPrice } = useServicesContext();

  return (
    <section id="services" className="bg-surface py-8 sm:py-16 md:py-24">
      {/* BLOCK-04: Наши услуги — карточки с ценами */}
      <div className="mx-auto max-w-content px-4 sm:px-6 md:px-10">
        <ScrollReveal>
          <h2 className="mb-4 sm:mb-6 text-center text-xs sm:text-caption uppercase tracking-widest text-ink-faint">
            <TextReveal>Наши услуги</TextReveal>
          </h2>
        </ScrollReveal>

        <div className="mx-auto max-w-5xl rounded-xl sm:rounded-2xl border-0 sm:bg-white px-4 py-2 sm:px-5 sm:py-3 md:px-6 md:py-4">
          <div className="grid grid-cols-1 gap-1.5 md:grid-cols-3 md:gap-2 items-stretch">
            {services.map((service, i) => {
              const mobileFeats = mobileFeatures[service.slug] || [];
              const desktopFeats = allFeatures[service.slug] || [];
              return (
                <div key={service.slug} className="flex flex-col">
                  {/* Mobile: compact card layout */}
                  <div className="md:hidden">
                    <div className="h-full px-4 py-3 rounded-xl bg-white/50">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-medium text-ink">{service.title}</h3>
                        <span className="text-sm font-medium text-accent">{`от ${getAreaPrice(service.slug)} ₽ / м²`}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-ink-light leading-relaxed">{service.descriptionShort}</p>
                      <AnimatePresence initial={false}>
                        {expanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ opacity: { duration: 0.3 }, height: { duration: 0.3, ease: "easeInOut" } }}
                            className="overflow-hidden"
                            style={{ transformOrigin: "top" }}
                          >
                            <div className="grid grid-cols-2 gap-1.5 mt-2">
                              {mobileFeats.map((feature) => (
                                <span key={feature} className="inline-flex items-center gap-1 rounded-full bg-accent/5 px-2.5 py-1 text-[11px] text-ink-light">
                                  <Check className="h-3 w-3 shrink-0 text-accent" strokeWidth={2.5} />
                                  {feature}
                                </span>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  <div className="hidden md:flex md:flex-col md:items-center md:text-center h-full">
                    <div>
                      <div className="mx-auto flex h-10 w-10 items-center justify-center shrink-0 rounded-full bg-accent-light text-accent">
                        {iconMap[service.icon] ?? <Sparkles className="h-5 w-5 stroke-[1.2]" />}
                      </div>
                      <h3 className="mt-2 text-base font-medium text-ink">{service.title}</h3>
                      <p className="text-lg font-light text-accent">{`от ${getAreaPrice(service.slug)} ₽ / м²`}</p>
                      <p className="mt-1 h-[4.5rem] max-w-[200px] text-xs text-ink-light leading-relaxed overflow-hidden">{service.descriptionShort}</p>
                    </div>

                    <AnimatePresence initial={false}>
                      {expanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ opacity: { duration: 0.3 }, height: { duration: 0.3, ease: "easeInOut" } }}
                          className="overflow-hidden mt-6"
                          style={{ transformOrigin: "bottom" }}
                        >
                          <div className="flex flex-col gap-2 text-left">
                            {desktopFeats.map((feature) => (
                              <div key={feature} className="flex items-start gap-2.5">
                                <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={2.5} />
                                <span className="text-sm text-ink-light">{feature}</span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Expand / collapse toggle — centered */}
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[10px] sm:text-[11px] uppercase tracking-wider text-ink-faint transition-all duration-200 hover:text-ink active:scale-95 touch-target"
            >
              {expanded ? "Свернуть" : "Подробнее"}
              <ChevronDown
                className={`h-3 w-3 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
              />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
