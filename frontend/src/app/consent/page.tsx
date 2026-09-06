import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { EMAIL } from "@/constants/contacts";

export const metadata: Metadata = {
  title: "Согласие на обработку данных | LIQUID",
  description: "Согласие на обработку персональных данных клининговой компании LIQUID в Донецке. Какие данные мы собираем и как их используем.",
  alternates: { canonical: "https://liquid-clean.ru/consent" },
  openGraph: {
    title: "Согласие на обработку данных | LIQUID",
    description: "Согласие на обработку персональных данных клининговой компании LIQUID в Донецке.",
    url: "https://liquid-clean.ru/consent",
  },
};

export default function ConsentPage() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-surface pt-24 sm:pt-32 pb-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 md:px-10">
          <Link
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-sm text-ink-light transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            Назад
          </Link>

          <div className="rounded-2xl border border-white/40 bg-white/50 p-6 backdrop-blur-md sm:p-8 md:p-10">
            <h1 className="mb-8 text-h3 text-ink">
              СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ
            </h1>

            <div className="space-y-6 text-body text-ink-light leading-relaxed">
              <p>
                Я, оставляя заявку на сайте, даю свое согласие Индивидуальному предпринимателю [ФИО], ИНН [номер], на обработку моих персональных данных.
              </p>

              <div>
                <p className="mb-2 font-medium text-ink">К персональным данным относятся:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>имя</li>
                  <li>номер телефона</li>
                  <li>адрес</li>
                </ul>
              </div>

              <div>
                <p className="mb-2 font-medium text-ink">Цели обработки:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>обработка заявки</li>
                  <li>связь со мной</li>
                  <li>оказание услуг</li>
                </ul>
              </div>

              <div>
                <p className="mb-2 font-medium text-ink">Я согласен на:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>сбор</li>
                  <li>запись</li>
                  <li>хранение</li>
                  <li>использование</li>
                  <li>передачу третьим лицам (в рамках оказания услуг)</li>
                </ul>
              </div>

              <p>
                Срок действия согласия: до достижения целей обработки или до момента отзыва.
              </p>

              <p>
                Я уведомлен, что могу отозвать согласие, направив запрос на email: <a href={`mailto:${EMAIL}`} className="text-accent underline">{EMAIL}</a>.
              </p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
