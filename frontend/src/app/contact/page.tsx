import type { Metadata } from "next";
import ContactClient from "./ContactClient";

export const metadata: Metadata = {
  title: "Контакты | LIQUID — клининг в Донецке",
  description: "Свяжитесь с клининговой компанией LIQUID в Донецке. Телефон, Telegram, email. Работаем ежедневно с 8:00 до 20:00. Закажите уборку онлайн.",
  alternates: { canonical: "https://liquidclean.ru/contact" },
  openGraph: {
    title: "Контакты | LIQUID — клининг в Донецке",
    description: "Свяжитесь с клининговой компанией LIQUID в Донецке. Телефон, Telegram, email.",
    url: "https://liquidclean.ru/contact",
  },
};

export default function ContactPage() {
  return <ContactClient />;
}
