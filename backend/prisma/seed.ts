import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_INITIAL_EMAIL;
  const adminPassword = process.env.ADMIN_INITIAL_PASSWORD;
  const adminName = process.env.ADMIN_INITIAL_NAME ?? "Liquid Admin";

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "ADMIN_INITIAL_EMAIL and ADMIN_INITIAL_PASSWORD must be set in environment variables. " +
      "Copy .env.example to .env and fill in the values."
    );
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      fullName: adminName,
      passwordHash,
      role: "ADMIN",
      isActive: true
    },
    create: {
      email: adminEmail,
      fullName: adminName,
      passwordHash,
      role: "ADMIN",
      isActive: true
    }
  });

  const services = [
    {
      slug: "standard-cleaning",
      title: "Поддерживающая уборка",
      summary: "Поддержание чистоты в вашем пространстве на регулярной основе",
      description:
        "Обеспыливание поверхностей, мытьё полов, уборка сантехники и кухни, вынос мусора.",
      basePrice: "149.00",
      currency: "RUB",
      durationMinutes: 150,
      sortOrder: 10,
      pricingRules: {
        unit: "m2",
        pricePerUnit: 149,
        recommendedFor: ["apartments", "houses"]
      },
      tiers: [
        { label: "Квартира", price: "149.00", unit: "м²", sortOrder: 10 },
        { label: "Дом", price: "149.00", unit: "м²", sortOrder: 20 },
        { label: "Офис", price: "149.00", unit: "м²", sortOrder: 30 }
      ]
    },
    {
      slug: "deep-cleaning",
      title: "Генеральная уборка",
      summary: "Глубокая очистка каждого уголка, включая труднодоступные места",
      description:
        "Всё из поддерживающей уборки + уборка верхних поверхностей, шкафов, плинтусов, бытовой техники изнутри.",
      basePrice: "229.00",
      currency: "RUB",
      durationMinutes: 300,
      sortOrder: 20,
      pricingRules: {
        unit: "m2",
        pricePerUnit: 229,
        recommendedFor: ["first-time customers", "seasonal resets"]
      },
      tiers: [
        { label: "Квартира", price: "229.00", unit: "м²", sortOrder: 10 },
        { label: "Дом", price: "229.00", unit: "м²", sortOrder: 20 },
        { label: "Офис", price: "229.00", unit: "м²", sortOrder: 30 }
      ]
    },
    {
      slug: "post-renovation",
      title: "Уборка после ремонта",
      summary: "Полное удаление строительной пыли, следов краски и затирки",
      description:
        "Всё из генеральной уборки + удаление строительной пыли, очистка от следов краски, клея и скотча, мытьё окон и рам.",
      basePrice: "279.00",
      currency: "RUB",
      durationMinutes: 360,
      sortOrder: 30,
      pricingRules: {
        unit: "m2",
        pricePerUnit: 279,
        recommendedFor: ["post-renovation", "move-in"]
      },
      tiers: [
        { label: "Квартира", price: "279.00", unit: "м²", sortOrder: 10 },
        { label: "Дом", price: "279.00", unit: "м²", sortOrder: 20 }
      ]
    }
  ];

  for (const service of services) {
    const { tiers, ...serviceData } = service;

    await prisma.service.upsert({
      where: { slug: service.slug },
      update: {
        ...serviceData,
        tiers: {
          deleteMany: {},
          create: tiers
        }
      },
      create: {
        ...serviceData,
        tiers: {
          create: tiers
        }
      }
    });
  }

  console.log(`Seeded admin user ${adminEmail} and ${services.length} services.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
