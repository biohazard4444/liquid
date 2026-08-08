// SHARED: используется и клиентским сайтом (app/checkout, components/sections), и админкой (app/admin) — менять с осторожностью
import { areaServices, additionalServices } from "./calculator-data";

interface ServiceCard {
  slug: string;
  title: string;
  price: string;
  description: string;
  descriptionShort: string;
  features: string[];
  when: string;
  icon: string;
}

// Helper to generate price display string from numeric price
function formatServicePrice(pricePerUnit: number): string {
  return `от ${pricePerUnit} ₽ / м²`;
}

// Helper to generate addon price display string
function formatAddonPrice(pricePerUnit: number, unit: string): string {
  const unitLabel = unit === "unit" ? "/шт" : "/м²";
  return `${pricePerUnit.toLocaleString("ru-RU")} ₽${unitLabel}`;
}

// Build price lookup from calculator-data
const servicePrices = Object.fromEntries(
  areaServices.map((s) => [s.slug, s.pricePerUnit])
);

const addonPrices = Object.fromEntries(
  additionalServices.map((s) => [s.slug, { price: s.pricePerUnit, unit: s.unit }])
);

// ─── Includes: система наследования ─────────────────────────────────────────

export const baseIncludes: string[] = [
  "Обеспыливание всех доступных поверхностей",
  "Влажная уборка полов",
  "Уборка кухни и сантехники",
  "Протирка зеркал и видимых поверхностей",
  "Вынос мусора и замена пакетов",
  "Обработка ручек и выключателей",
];

export const deepIncludes: string[] = [
  ...baseIncludes,
  "Уборка верхних поверхностей и шкафов",
  "Чистка плинтусов, радиаторов и труднодоступных мест",
  "Глубокая очистка кухни (жир, фасады, техника изнутри)",
  "Удаление налёта в санузле и чистка швов",
  "Мытьё стеклянных поверхностей и светильников",
];

export const postRenovationIncludes: string[] = [
  ...deepIncludes,
  "Удаление строительной пыли со всех поверхностей",
  "Очистка от следов краски, клея, затирки",
  "Мытьё окон, рам и подоконников + мойка москитных сеток",
  "Глубокая очистка полов от строительных смесей",
  "Очистка вентиляции и осветительных приборов",
];

// ─── Plans: mapping tiers to includes for UI display ────────────────────────

export const plans = [
  { id: "base", name: "Поддерживающая", includes: baseIncludes },
  { id: "deep", name: "Генеральная", extends: "base", parentLabel: "поддерживающей", includes: deepIncludes },
  { id: "post", name: "После ремонта", extends: "deep", parentLabel: "генеральной", includes: postRenovationIncludes },
];

// ─── Services ───────────────────────────────────────────────────────────────

export const services: ServiceCard[] = [
  {
    slug: "standard-cleaning",
    title: "Поддерживающая уборка",
    price: formatServicePrice(servicePrices["standard-cleaning"]),
    descriptionShort: "Регулярная уборка для поддержания чистоты.",
    description:
      "Регулярная уборка для поддержания чистоты. Идеально подходит для квартир, домов и офисов, где нужно ежедневно или еженедельно поддерживать порядок.",
    features: baseIncludes,
    when: "Регулярно: еженедельно или раз в 2 недели",
    icon: "Sparkles",
  },
  {
    slug: "deep-cleaning",
    title: "Генеральная уборка",
    price: formatServicePrice(servicePrices["deep-cleaning"]),
    descriptionShort: "Глубокая очистка каждого уголка вашего дома.",
    description:
      "Глубокая очистка каждого уголка вашего дома. Включает все виды работ поддерживающей уборки, а также уборку труднодоступных мест, верхних поверхностей и бытовой техники.",
    features: deepIncludes,
    when: "1–2 раза в год, перед праздниками, при смене сезона",
    icon: "Home",
  },
  {
    slug: "post-renovation",
    title: "Уборка после ремонта",
    price: formatServicePrice(servicePrices["post-renovation"]),
    descriptionShort: "Полная очистка помещения после стройки.",
    description:
      "Полная очистка помещения от строительной пыли, следов краски, клея и затирки. Вернём вашему дому чистоту и свежесть после ремонтных работ.",
    features: postRenovationIncludes,
    when: "Сразу после завершения ремонта или капитального ремонта",
    icon: "Building",
  },
];

// Дополнительные услуги (для страницы /services)
export const additionalServicesData = [
  {
    title: "Мойка стандартных окон",
    price: formatAddonPrice(addonPrices["standard-window"].price, addonPrices["standard-window"].unit),
    description: "Мытьё стёкол, рам, подоконников и отливов снаружи и внутри. Мойка москитных сеток.",
  },
  {
    title: "Мойка балконного блока",
    price: formatAddonPrice(addonPrices["balcony-block"].price, addonPrices["balcony-block"].unit),
    description: "Полная мойка балконного блока: стекла, рамы, двери, пол.",
  },

  {
    title: "Мойка СВЧ и духового шкафа",
    price: formatAddonPrice(addonPrices["microwave-cleaning"].price, addonPrices["microwave-cleaning"].unit),
    description: "Внутренняя мойка микроволновой печи и духовки с удалением жира.",
  },
  {
    title: "Мойка холодильника",
    price: formatAddonPrice(addonPrices["fridge-cleaning"].price, addonPrices["fridge-cleaning"].unit),
    description: "Полная мойка холодильника изнутри: полки, ящики, уплотнители.",
  },
  {
    title: "Чистка межплиточных швов",
    price: formatAddonPrice(addonPrices["tile-joint-cleaning"].price, addonPrices["tile-joint-cleaning"].unit),
    description: "Глубокая чистка и отбеливание межплиточных швов на кухне и в ванной.",
  },
  {
    title: "Мойка фасадов",
    price: formatAddonPrice(addonPrices["facade-washing"].price, addonPrices["facade-washing"].unit),
    description: "Мытьё наружных фасадов зданий — стен, витрин, фасадных панелей.",
  },
];
