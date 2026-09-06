import type { Metadata } from "next";
import AboutClient from "./AboutClient";

export const metadata: Metadata = {
  title: "О компании LIQUID — клининг в Донецке",
  description: "Клининговая компания LIQUID в Донецке. Работаем по чек-листу, страхуем имущество, гарантируем результат. Фиксированная стоимость, фотоотчёт после каждой уборки.",
  alternates: { canonical: "https://liquid-clean.ru/about" },
  openGraph: {
    title: "О компании LIQUID — клининг в Донецке",
    description: "Клининговая компания LIQUID в Донецке. Работаем по чек-листу, страхуем имущество, гарантируем результат.",
    url: "https://liquid-clean.ru/about",
  },
};

export default function AboutPage() {
  return <AboutClient />;
}
