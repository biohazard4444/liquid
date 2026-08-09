import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { ClientShell } from "@/components/layout/ClientShell";
import { Providers } from "@/components/layout/Providers";
import { YandexMetrika } from "@/components/analytics/YandexMetrika";
import { LocalBusinessSchema } from "@/components/analytics/LocalBusinessSchema";
import { CaptchaGate } from "@/components/ui/CaptchaGate";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "Клининг Донецк — генеральная уборка квартир | LIQUID",
  description: "Клининговая компания LIQUID в Донецке. Генеральная уборка квартир и домов по фиксированной цене за м². Работаем по чек-листу, без пропусков и переделок. Быстрый выезд, контроль качества и фотоотчёт. Минимальный заказ — от 7500 ₽.",
  keywords: ["клининг", "уборка", "Донецк", "уборка квартир", "уборка домов", "уборка офисов", "генеральная уборка", "поддерживающая уборка", "уборка после ремонта"],
  icons: {
    icon: "/favicon.svg",
  },
  openGraph: {
    title: "Клининг Донецк — генеральная уборка квартир | LIQUID",
    description: "Клининговая компания LIQUID в Донецке. Генеральная уборка квартир и домов по фиксированной цене за м². Работаем по чек-листу, без пропусков и переделок.",
    url: "https://liquid-clean.ru",
    siteName: "LIQUID",
    locale: "ru_RU",
    type: "website",
  },
  other: {
    "google-site-verification": "kgCl2-1C4hhTYpz5S3FRyjY6svqNeoOWgxGnkKNEmR8",
    "yandex-verification": "9295fc54bea48d41",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <head>
        <LocalBusinessSchema />
      </head>
      <body className="font-sans text-ink antialiased flex flex-col min-h-screen">
        <YandexMetrika />
        <Script
          src="https://smartcaptcha.yandexcloud.net/captcha.js"
          strategy="afterInteractive"
        />
        <ErrorBoundary>
          <Providers>
            <CaptchaGate>
              <ClientShell>{children}</ClientShell>
            </CaptchaGate>
          </Providers>
        </ErrorBoundary>
      </body>
    </html>
  );
}
