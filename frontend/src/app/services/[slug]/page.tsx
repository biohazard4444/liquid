import type { Metadata } from "next";
import ServiceDetailClient from "./ServiceDetailClient";

const serviceMeta: Record<string, { title: string; description: string }> = {
  "standard-cleaning": {
    title: "Поддерживающая уборка квартир в Донецке | LIQUID",
    description: "Регулярная поддерживающая уборка квартир и домов в Донецке от 149₽/м². Профессиональные средства, чек-лист, фиксированная цена. Закажите клининг онлайн.",
  },
  "deep-cleaning": {
    title: "Генеральная уборка квартир в Донецке | LIQUID",
    description: "Генеральная уборка квартир и домов в Донецке от 229₽/м². Глубокая очистка всех поверхностей, техники и сантехники. Работаем по чек-листу из 30+ пунктов.",
  },
  "post-renovation": {
    title: "Уборка после ремонта в Донецке | LIQUID",
    description: "Уборка после ремонта квартир и офисов в Донецке от 279₽/м². Удаление строительной пыли, следов краски и клея. Фиксированная стоимость.",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const meta = serviceMeta[slug];

  if (!meta) {
    return {
      title: "Услуга | LIQUID — клининг в Донецке",
      description: "Профессиональный клининг в Донецке. Закажите уборку онлайн.",
    };
  }

  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: `https://liquid-clean.ru/services/${slug}` },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: `https://liquid-clean.ru/services/${slug}`,
    },
  };
}

export default function ServiceDetailPage() {
  return <ServiceDetailClient />;
}