"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { TextReveal } from "@/components/ui/scroll-reveal";
import { SmartCaptcha } from "@/components/ui/SmartCaptcha";
import Image from "next/image";

const CAPTCHA_TOKEN_KEY = "liquid_captcha_token";

// BLOCK-01: Клиент — Hero секция (заголовок + CTA + фоновое изображение)
export function Hero() {
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem(CAPTCHA_TOKEN_KEY);
    if (saved) setCaptchaToken(saved);
  }, []);

  const handleCaptchaToken = (token: string | null) => {
    setCaptchaToken(token);
    if (token) {
      localStorage.setItem(CAPTCHA_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(CAPTCHA_TOKEN_KEY);
    }
  };

  return (
    <section className="relative flex min-h-[50vh] sm:min-h-[65vh] items-start overflow-hidden bg-white md:min-h-screen md:items-center">
      {/* Hero image — fade in */}
      <motion.div
        className="pointer-events-none absolute top-0 right-0 bottom-0 w-[70%] hidden md:block"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
      >
        <Image
          src="/4b777b2e-4bf0-4302-b05a-31484953512a.png"
          alt=""
          fill
          sizes="(max-width: 768px) 0%, 70vw"
          className="object-cover object-right-bottom"
          priority
        />
      </motion.div>
      <motion.div
        className="pointer-events-none absolute top-0 right-0 bottom-0 w-full md:hidden"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
      >
        <Image
          src="/4b777b2e-4bf0-4302-b05a-31484953512a.png"
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-center"
          priority
        />
      </motion.div>

      {/* Gradient overlay for text readability — left side only */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(to right, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.6) 40%, transparent 65%)" }} />

      {/* Content */}
      <div className="relative z-10 mx-auto w-full max-w-content px-5 sm:px-6 md:px-10">
        <div className="flex items-start pt-20 sm:pt-24 md:items-center md:pt-0">
          <div className="flex flex-col gap-5 sm:gap-6">
            <div className="flex flex-col">
              <motion.h1
                className="text-[1.5rem] font-light leading-tight text-ink sm:text-[1.75rem] md:text-[3.5rem]"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.3, ease: "easeOut" }}
              >
                <TextReveal>Профессиональная уборка</TextReveal>
              </motion.h1>

              <motion.h1
                className="text-[1.5rem] font-medium leading-tight text-ink sm:text-[1.75rem] md:text-[3.5rem]"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
              >
                <TextReveal>в Донецке</TextReveal>
              </motion.h1>
            </div>

            <motion.p
              className="max-w-sm text-body-lg text-ink-light sm:max-w-md"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.7, ease: "easeOut" }}
            >
              <TextReveal>Квартиры, дома, офисы. Фиксированная стоимость до начала работ.</TextReveal>
            </motion.p>

            <motion.div
              className="mt-2 sm:mt-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.9, ease: "easeOut" }}
            >
              {!captchaToken && (
                <div className="mb-3">
                  <SmartCaptcha onToken={handleCaptchaToken} />
                </div>
              )}
              <a
                href="/checkout"
                onClick={(e) => { if (!captchaToken) e.preventDefault(); }}
                className={`group inline-flex w-fit shrink-0 touch-target items-center gap-2 sm:gap-3 rounded-full px-4 sm:px-6 py-2 sm:py-2.5 text-xs sm:text-caption uppercase transition-all duration-200 ease-in-out ${
                  captchaToken
                    ? "bg-accent text-white shadow-[0_4px_16px_rgba(111,182,237,0.4)] hover:bg-accent-deep hover:shadow-[0_6px_24px_rgba(111,182,237,0.55)] hover:scale-[1.03] active:scale-95"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                Рассчитать стоимость
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </a>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
