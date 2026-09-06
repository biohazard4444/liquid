import type { Metadata } from "next";
import ServicesClient from "./ServicesClient";

export const metadata: Metadata = {
  title: "Услуги клининга в Донецке | LIQUID",
  description: "Поддерживающая уборка от 149₽/м², генеральная от 229₽/м², уборка после ремонта от 279₽/м². Дополнительно: мойка окон, холодильника, СВЧ. Закажите клининг в Донецке.",
  alternates: { canonical: "https://liquid-clean.ru/services" },
  openGraph: {
    title: "Услуги клининга в Донецке | LIQUID",
    description: "Поддерживающая от 149₽/м², генеральная от 229₽/м², после ремонта от 279₽/м². Закажите клининг в Донецке.",
    url: "https://liquid-clean.ru/services",
  },
};

export default function ServicesPage() {
  return <ServicesClient />;
}
