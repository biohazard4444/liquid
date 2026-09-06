import { PHONE_RAW, EMAIL, CHANNEL_URL, SUPPORT_URL } from "../../constants/contacts";
import { MIN_ORDER_PRICE } from "@shared/pricing";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://liquid-clean.ru";

export function LocalBusinessSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "LIQUID",
    description: "Профессиональная уборка квартир, домов и офисов в Донецке",
    url: SITE_URL,
    logo: `${SITE_URL}/og-image.png`,
    image: `${SITE_URL}/og-image.png`,
    telephone: PHONE_RAW,
    email: EMAIL,
    sameAs: [CHANNEL_URL, SUPPORT_URL],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Донецк",
      addressCountry: "RU",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 48.0037,
      longitude: 37.8024,
    },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "08:00",
      closes: "20:00",
    },
    priceRange: `${MIN_ORDER_PRICE}₽ — 50000₽`,
    areaServed: {
      "@type": "City",
      name: "Донецк",
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Клининговые услуги",
      itemListElement: [
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: "Поддерживающая уборка",
            description: "Регулярная уборка квартир и домов",
          },
          price: "149",
          priceCurrency: "RUB",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: "149",
            priceCurrency: "RUB",
            unitText: "м²",
          },
        },
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: "Генеральная уборка",
            description: "Глубокая уборка всех помещений",
          },
          price: "229",
          priceCurrency: "RUB",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: "229",
            priceCurrency: "RUB",
            unitText: "м²",
          },
        },
        {
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: "Уборка после ремонта",
            description: "Уборка помещений после ремонтных работ",
          },
          price: "279",
          priceCurrency: "RUB",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: "279",
            priceCurrency: "RUB",
            unitText: "м²",
          },
        },
      ],
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.8",
      reviewCount: "50",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
