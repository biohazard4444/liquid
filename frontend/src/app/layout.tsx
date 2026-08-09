import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { ClientShell } from "@/components/layout/ClientShell";
import { Providers } from "@/components/layout/Providers";
import { YandexMetrika } from "@/components/analytics/YandexMetrika";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: "LIQUID — Клининг сервис",
  description: "Профессиональный клининг квартир, домов и офисов",
  icons: {
    icon: "/favicon.svg",
  },
  other: {
    "google-site-verification": "kgCl2-1C4hhTYpz5S3FRyjY6svqNeoOWgxGnkKNEmR8",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body className="font-sans text-ink antialiased flex flex-col min-h-screen">
        <YandexMetrika />
        <Script
          src="https://smartcaptcha.yandexcloud.net/captcha.js"
          strategy="afterInteractive"
        />
        <ErrorBoundary>
          <Providers>
            <ClientShell>{children}</ClientShell>
          </Providers>
        </ErrorBoundary>
      </body>
    </html>
  );
}
