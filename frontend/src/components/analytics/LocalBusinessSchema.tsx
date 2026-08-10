export function LocalBusinessSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: "LIQUID",
    description: "Профессиональная уборка квартир, домов и офисов в Донецке",
    url: "https://liquid-clean.ru",
    logo: "https://liquid-clean.ru/og-image.png",
    image: "https://liquid-clean.ru/og-image.png",
    telephone: "+79490892272",
    email: "liquid.don@mail.ru",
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
    priceRange: "7500₽ — 50000₽",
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
