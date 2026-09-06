import type { Metadata } from "next";
import { Suspense } from "react";
import CheckoutClient from "./CheckoutClient";

export const metadata: Metadata = {
  title: "Рассчитать стоимость уборки | LIQUID",
  description: "Калькулятор стоимости клининга в Донецке. Рассчитайте цену за 30 секунд: выберите тип уборки, площадь и дополнительные услуги. Фиксированная цена без скрытых платежей.",
  alternates: { canonical: "https://liquid-clean.ru/checkout" },
  openGraph: {
    title: "Рассчитать стоимость уборки | LIQUID",
    description: "Калькулятор стоимости клининга в Донецке. Рассчитайте цену за 30 секунд.",
    url: "https://liquid-clean.ru/checkout",
  },
};

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-accent" />
        </div>
      }
    >
      <CheckoutClient />
    </Suspense>
  );
}
