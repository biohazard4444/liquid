import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { PHONE_RAW, PHONE_DISPLAY, EMAIL } from "@/constants/contacts";

export const metadata: Metadata = {
  title: "Политика конфиденциальности | LIQUID",
  description: "Политика конфиденциальности клининговой компании LIQUID в Донецке. Порядок обработки и защиты персональных данных клиентов.",
  alternates: { canonical: "https://liquid-clean.ru/privacy" },
  openGraph: {
    title: "Политика конфиденциальности | LIQUID",
    description: "Политика конфиденциальности клининговой компании LIQUID в Донецке.",
    url: "https://liquid-clean.ru/privacy",
  },
};

export default function PrivacyPage() {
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
              ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ
            </h1>

            <div className="space-y-8 text-body text-ink-light leading-relaxed">
              {/* 1 */}
              <div>
                <h2 className="mb-3 font-medium text-ink">1. Общие положения</h2>
                <p>
                  Настоящая политика обработки персональных данных составлена в соответствии с требованиями Федерального закона №152-ФЗ «О персональных данных» и определяет порядок обработки персональных данных и меры по обеспечению безопасности персональных данных.
                </p>
                <p className="mt-2">
                  Оператор: Индивидуальный предприниматель [ФИО], ИНН [номер], ОГРНИП [номер].
                </p>
              </div>

              {/* 2 */}
              <div>
                <h2 className="mb-3 font-medium text-ink">2. Персональные данные, которые обрабатываются</h2>
                <p>Оператор может обрабатывать следующие персональные данные пользователя:</p>
                <ul className="mt-2 list-disc pl-5 space-y-1">
                  <li>ФИО</li>
                  <li>номер телефона</li>
                  <li>адрес объекта (для оказания услуг)</li>
                  <li>иные данные, предоставленные пользователем добровольно</li>
                </ul>
              </div>

              {/* 3 */}
              <div>
                <h2 className="mb-3 font-medium text-ink">3. Цели обработки</h2>
                <p>Персональные данные обрабатываются для:</p>
                <ul className="mt-2 list-disc pl-5 space-y-1">
                  <li>обработки заявок и обратной связи</li>
                  <li>оказания клининговых услуг</li>
                  <li>заключения и исполнения договоров</li>
                  <li>информирования клиента</li>
                </ul>
              </div>

              {/* 4 */}
              <div>
                <h2 className="mb-3 font-medium text-ink">4. Правовые основания</h2>
                <p>Обработка персональных данных осуществляется на основании:</p>
                <ul className="mt-2 list-disc pl-5 space-y-1">
                  <li>согласия субъекта персональных данных</li>
                  <li>исполнения договора</li>
                </ul>
              </div>

              {/* 5 */}
              <div>
                <h2 className="mb-3 font-medium text-ink">5. Порядок обработки</h2>
                <p>
                  Обработка персональных данных осуществляется с использованием автоматизированных и неавтоматизированных средств.
                </p>
              </div>

              {/* 6 */}
              <div>
                <h2 className="mb-3 font-medium text-ink">6. Передача третьим лицам</h2>
                <p>Персональные данные могут передаваться:</p>
                <ul className="mt-2 list-disc pl-5 space-y-1">
                  <li>сотрудникам/исполнителям для оказания услуг</li>
                  <li>платежным системам при оплате</li>
                </ul>
              </div>

              {/* 7 */}
              <div>
                <h2 className="mb-3 font-medium text-ink">7. Срок хранения</h2>
                <p>
                  Персональные данные хранятся не дольше, чем это необходимо для целей обработки.
                </p>
              </div>

              {/* 8 */}
              <div>
                <h2 className="mb-3 font-medium text-ink">8. Защита данных</h2>
                <p>
                  Оператор принимает необходимые меры для защиты персональных данных.
                </p>
              </div>

              {/* 9 */}
              <div>
                <h2 className="mb-3 font-medium text-ink">9. Права пользователя</h2>
                <p>Пользователь имеет право:</p>
                <ul className="mt-2 list-disc pl-5 space-y-1">
                  <li>получить информацию о своих данных</li>
                  <li>требовать их уточнения или удаления</li>
                </ul>
              </div>

              {/* 10 */}
              <div>
                <h2 className="mb-3 font-medium text-ink">10. Контакты</h2>
                <p>По вопросам обработки данных:</p>
                <p className="mt-1">Email: <a href={`mailto:${EMAIL}`} className="text-accent underline">{EMAIL}</a></p>
                <p>Телефон: <a href={`tel:${PHONE_RAW}`} className="text-accent underline">{PHONE_DISPLAY}</a></p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
