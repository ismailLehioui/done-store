const { Prisma, PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const products = [
  {
    name: "Écouteurs Bluetooth TWS",
    slug: "ecouteurs-bluetooth-tws-lp40",
    description: "Écouteurs sans fil avec Bluetooth, microphone intégré et boîtier de recharge compact.",
    brand: "Lenovo",
    model: "LP40 Pro",
    price: "39.000",
    stock: 20,
  },
  {
    name: "Batterie externe 20000mAh",
    slug: "power-bank-20000mah",
    description: "Batterie externe haute capacité pour recharger vos appareils mobiles pendant vos déplacements.",
    brand: "Xiaomi",
    model: "Redmi 20000mAh",
    price: "75.000",
    stock: 12,
  },
  {
    name: "Câble USB-C 1 mètre",
    slug: "cable-usbc-baseus",
    description: "Câble de recharge et transfert de données avec conception renforcée et connecteurs USB-C.",
    brand: "Baseus",
    model: "Cafule Type-C",
    price: "19.000",
    stock: 25,
  },
  {
    name: "Verre trempé iPhone",
    slug: "verre-trempe-iphone",
    description: "Protection d'écran en verre trempé contre les rayures et les chocs du quotidien.",
    brand: "Generic",
    model: "iPhone 15 / 16 / 17",
    price: "12.000",
    stock: 40,
  },
  {
    name: "Support téléphone voiture",
    slug: "support-telephone-voiture",
    description: "Support pratique pour maintenir votre smartphone en toute sécurité pendant vos trajets.",
    brand: "Baseus",
    model: "Gravity Car Mount",
    price: "35.000",
    stock: 10,
  },
  {
    name: "Montre connectée Redmi Watch",
    slug: "montre-redmi-watch",
    description: "Montre connectée avec suivi d'activité, notifications, écran couleur et suivi sportif.",
    brand: "Xiaomi",
    model: "Redmi Watch 5 Lite",
    price: "199.000",
    stock: 8,
  },
  {
    name: "Écouteurs filaires USB-C",
    slug: "ecouteurs-filaires-usbc",
    description: "Écouteurs filaires avec microphone intégré et connexion USB-C pour une utilisation quotidienne.",
    brand: "Samsung",
    model: "EO-IC100",
    price: "35.000",
    stock: 18,
  },
  {
    name: "Mini Ring Light LED",
    slug: "mini-ring-light-led",
    description: "Éclairage LED compact pour selfies, vidéos, appels vidéo et création de contenu.",
    brand: "Generic",
    model: "RL-01",
    price: "25.000",
    stock: 15,
  },
];

const applyChanges = process.argv.includes("--apply");
const confirmedProduction = process.argv.includes("--confirm-production");

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be supplied by the environment.");
  }
  if (applyChanges && !confirmedProduction) {
    throw new Error("Production writes require both --apply and --confirm-production.");
  }

  const result = await prisma.$transaction(async (transaction) => {
    const category = await transaction.productCategory.findUnique({
      where: { name: "Accessoires" },
      select: { id: true, isActive: true },
    });

    if (!category || !category.isActive) {
      throw new Error('Active product category "Accessoires" was not found.');
    }

    const slugs = products.map(({ slug }) => slug);
    const existing = await transaction.product.findMany({
      where: { slug: { in: slugs } },
      select: { slug: true },
    });

    if (existing.length > 0) {
      throw new Error(`No products were inserted; these slugs already exist: ${existing.map(({ slug }) => slug).join(", ")}`);
    }

    if (!applyChanges) {
      return { created: 0, dryRun: true };
    }

    const { count } = await transaction.product.createMany({
      data: products.map(({ price, ...product }) => ({
        ...product,
        price: new Prisma.Decimal(price),
        images: [],
        isPublished: true,
        categoryId: category.id,
      })),
    });

    return { created: count, dryRun: false };
  });

  if (result.dryRun) {
    console.log(`Dry run successful: ${products.length} products are ready for category "Accessoires". No data was written.`);
    console.log("Run with --apply --confirm-production to insert and publish them.");
    return;
  }

  console.log(`Created and published ${result.created} products in category "Accessoires" without images.`);
}

main()
  .catch((error) => {
    console.error("Accessory product import failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
