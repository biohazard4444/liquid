import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ClientShell } from "@/components/layout/ClientShell";
import { Providers } from "@/components/layout/Providers";
import { YandexMetrika } from "@/components/analytics/YandexMetrika";
import { LocalBusinessSchema } from "@/components/analytics/LocalBusinessSchema";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#111111" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL("https://liquidclean.ru"),
  manifest: "/manifest.json",
  title: {
    default: "Клининг Донецк — генеральная уборка квартир | LIQUID",
    template: "%s | LIQUID — клининг в Донецке",
  },
  description: "Клининговая компания LIQUID в Донецке. Генеральная уборка квартир и домов по фиксированной цене за м². Работаем по чек-листу, без пропусков и переделок. Быстрый выезд, контроль качества и фотоотчёт. Минимальный заказ — от 7500 ₽.",
  keywords: ["клининг", "уборка", "Донецк", "уборка квартир", "уборка домов", "уборка офисов", "генеральная уборка", "поддерживающая уборка", "уборка после ремонта"],
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png", sizes: "2000x2000" }],
    apple: [{ url: "/icons/liquid-pwa-1024.png", type: "image/png", sizes: "1024x1024" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "LIQUID",
  },
  openGraph: {
    title: "Клининг Донецк — генеральная уборка квартир | LIQUID",
    description: "Клининговая компания LIQUID в Донецке. Генеральная уборка квартир и домов по фиксированной цене за м². Работаем по чек-листу, без пропусков и переделок.",
    url: "https://liquidclean.ru",
    siteName: "LIQUID",
    locale: "ru_RU",
    type: "website",
    images: [
      {
        url: "https://liquidclean.ru/og-image.png",
        width: 1200,
        height: 1200,
        alt: "LIQUID — клининг в Донецке",
        type: "image/png",
      },
    ],
  },
  other: {
    "google-site-verification": "kgCl2-1C4hhTYpz5S3FRyjY6svqNeoOWgxGnkKNEmR8",
    "yandex-verification": "9295fc54bea48d41",
    "twitter:card": "summary_large_image",
    "twitter:title": "Клининг Донецк — генеральная уборка квартир | LIQUID",
    "twitter:description": "Клининговая компания LIQUID в Донецке. Уборка квартир и домов по фиксированной цене за м². Работаем по чек-листу.",
    "twitter:image": "https://liquidclean.ru/og-image.png",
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
        <ErrorBoundary>
          <Providers>
            <ClientShell>{children}</ClientShell>
          </Providers>
        </ErrorBoundary>
      </body>
    </html>
  );
}
