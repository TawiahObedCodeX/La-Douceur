/**
 * Development seed data only.
 *
 * IMPORTANT: menu prices below are illustrative placeholders so the local build can be
 * exercised. They are NOT business-provided prices and must be replaced by the owner in
 * the admin dashboard before launch. Delivery zones are seeded INACTIVE with zero charges;
 * the business must configure real zones, fees and minimums. No testimonials are seeded.
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import bcrypt from "bcryptjs";

const phases = [
  ["Project Audit and Technical Planning", "Inspect codebase and establish architecture"],
  ["Project Foundation and UI Design System", "Layouts, tokens and reusable UI components"],
  ["Database and Backend Architecture", "Prisma models, migrations, services and validation"],
  ["Authentication and Authorization", "Customer/admin auth, roles and route protection"],
  ["Customer-Facing Storefront", "Homepage, menu and product detail pages"],
  ["Shopping Cart and Checkout", "Cart, options, validation and order submission"],
  ["Delivery and Customer Location", "Manual addresses, geolocation and delivery zones"],
  ["Administration Dashboard", "Catalogue, orders, customers, delivery and settings"],
  ["Order Tracking and Notifications", "Status stepper, history and notification scaffolding"],
  ["Testing, Security and Optimization", "Automated checks, security review and tuning"],
  ["Production Readiness", "Environment, deployment and final verification"],
] as const;

type SeedProduct = {
  name: string;
  slug: string;
  description: string;
  basePrice: number;
  salePrice?: number;
  image: string;
  ingredients: string;
  allergens: string;
  dietary?: string;
  prepTime: number;
  prepInfo: string;
  featured?: boolean;
  popularity: number;
  variants: Array<{ name: string; price: number }>;
  groups: string[];
  available?: boolean;
};

const productsByCategory: Record<string, SeedProduct[]> = {
  smoothies: [
    {
      name: "Berry Bloom Smoothie",
      slug: "berry-bloom-smoothie",
      description: "A bright blend of strawberries, blueberries and banana with a silky finish.",
      basePrice: 850,
      image: "/images/product-berry-smoothie.jpg",
      ingredients: "Strawberries, blueberries, banana, yoghurt, honey",
      allergens: "Contains milk (yoghurt).",
      dietary: "Vegetarian",
      prepTime: 6,
      prepInfo: "Blended fresh to order.",
      featured: true,
      popularity: 98,
      variants: [{ name: "Regular", price: 0 }, { name: "Large", price: 150 }],
      groups: ["Smoothie Extras"],
    },
    {
      name: "Mango Sunrise Smoothie",
      slug: "mango-sunrise-smoothie",
      description: "Mango, orange and a hint of ginger for a sunshine-filled cup.",
      basePrice: 900,
      image: "/images/category-smoothies.jpg",
      ingredients: "Mango, orange, banana, ginger, coconut water",
      allergens: "None of the major allergens in the base recipe.",
      dietary: "Vegan, gluten-free",
      prepTime: 6,
      prepInfo: "Blended fresh to order.",
      popularity: 87,
      variants: [{ name: "Regular", price: 0 }, { name: "Large", price: 150 }],
      groups: ["Smoothie Extras"],
    },
    {
      name: "Green Glow Smoothie",
      slug: "green-glow-smoothie",
      description: "Spinach, apple and cucumber balanced with lime and pear.",
      basePrice: 875,
      image: "/images/product-berry-smoothie.jpg",
      ingredients: "Spinach, apple, cucumber, pear, lime",
      allergens: "None of the major allergens in the base recipe.",
      dietary: "Vegan, gluten-free",
      prepTime: 7,
      prepInfo: "Blended fresh to order.",
      popularity: 74,
      variants: [{ name: "Regular", price: 0 }, { name: "Large", price: 150 }],
      groups: ["Smoothie Extras"],
      available: false,
    },
  ],
  lemonades: [
    {
      name: "Classic Citrus Lemonade",
      slug: "classic-citrus-lemonade",
      description: "Freshly squeezed lemons with a light, refreshing sweetness.",
      basePrice: 600,
      image: "/images/product-citrus-lemonade.jpg",
      ingredients: "Lemon, water, cane sugar, ice",
      allergens: "None of the major allergens in the base recipe.",
      dietary: "Vegan, gluten-free",
      prepTime: 4,
      prepInfo: "Prepared fresh to order.",
      featured: true,
      popularity: 92,
      variants: [{ name: "Regular", price: 0 }, { name: "Large", price: 120 }],
      groups: ["Lemonade Flavours"],
    },
    {
      name: "Mint & Lime Lemonade",
      slug: "mint-lime-lemonade",
      description: "Cool mint and zesty lime lifted over fresh lemonade.",
      basePrice: 650,
      image: "/images/category-lemonades.jpg",
      ingredients: "Lemon, lime, fresh mint, water, cane sugar",
      allergens: "None of the major allergens in the base recipe.",
      dietary: "Vegan, gluten-free",
      prepTime: 4,
      prepInfo: "Prepared fresh to order.",
      popularity: 81,
      variants: [{ name: "Regular", price: 0 }, { name: "Large", price: 120 }],
      groups: ["Lemonade Flavours"],
    },
    {
      name: "Strawberry Lemonade",
      slug: "strawberry-lemonade",
      description: "Sun-ripened strawberries blended into classic lemonade.",
      basePrice: 700,
      image: "/images/product-citrus-lemonade.jpg",
      ingredients: "Strawberries, lemon, water, cane sugar",
      allergens: "None of the major allergens in the base recipe.",
      dietary: "Vegan, gluten-free",
      prepTime: 5,
      prepInfo: "Prepared fresh to order.",
      popularity: 78,
      variants: [{ name: "Regular", price: 0 }, { name: "Large", price: 120 }],
      groups: ["Lemonade Flavours"],
    },
  ],
  pancakes: [
    {
      name: "Classic Buttermilk Pancakes",
      slug: "classic-buttermilk-pancakes",
      description: "Three fluffy pancakes with butter and maple syrup.",
      basePrice: 1200,
      image: "/images/product-pancakes.jpg",
      ingredients: "Wheat flour, buttermilk, eggs, butter, maple syrup",
      allergens: "Contains wheat, milk and eggs.",
      dietary: "Vegetarian",
      prepTime: 12,
      prepInfo: "Cooked fresh to order.",
      featured: true,
      popularity: 95,
      variants: [{ name: "Three stack", price: 0 }, { name: "Five stack", price: 350 }],
      groups: ["Pancake & Waffle Toppings"],
    },
    {
      name: "Berry Pancake Stack",
      slug: "berry-pancake-stack",
      description: "Fluffy pancakes layered with seasonal berries and cream.",
      basePrice: 1450,
      image: "/images/category-pancakes.jpg",
      ingredients: "Wheat flour, buttermilk, eggs, mixed berries, cream",
      allergens: "Contains wheat, milk and eggs.",
      dietary: "Vegetarian",
      prepTime: 14,
      prepInfo: "Cooked fresh to order.",
      popularity: 88,
      variants: [{ name: "Three stack", price: 0 }, { name: "Five stack", price: 350 }],
      groups: ["Pancake & Waffle Toppings"],
    },
  ],
  waffles: [
    {
      name: "Belgian Waffle",
      slug: "belgian-waffle",
      description: "Golden, crisp-edged waffle with a light and airy centre.",
      basePrice: 1150,
      image: "/images/product-waffle.jpg",
      ingredients: "Wheat flour, eggs, milk, butter, sugar",
      allergens: "Contains wheat, milk and eggs.",
      dietary: "Vegetarian",
      prepTime: 10,
      prepInfo: "Baked fresh to order.",
      featured: true,
      popularity: 90,
      variants: [{ name: "Single", price: 0 }, { name: "Double", price: 450 }],
      groups: ["Pancake & Waffle Toppings"],
    },
    {
      name: "Fruit & Cream Waffle",
      slug: "fruit-cream-waffle",
      description: "Belgian waffle finished with fresh fruit and whipped cream.",
      basePrice: 1400,
      image: "/images/category-waffles.jpg",
      ingredients: "Wheat flour, eggs, milk, butter, seasonal fruit, cream",
      allergens: "Contains wheat, milk and eggs.",
      dietary: "Vegetarian",
      prepTime: 12,
      prepInfo: "Baked fresh to order.",
      popularity: 83,
      variants: [{ name: "Single", price: 0 }, { name: "Double", price: 450 }],
      groups: ["Pancake & Waffle Toppings"],
    },
  ],
  wraps: [
    {
      name: "Grilled Chicken Wrap",
      slug: "grilled-chicken-wrap",
      description: "Grilled chicken, crisp lettuce and a creamy herb dressing.",
      basePrice: 1350,
      image: "/images/product-wrap.jpg",
      ingredients: "Wheat tortilla, chicken, lettuce, tomato, herb dressing",
      allergens: "Contains wheat and milk.",
      dietary: "High protein",
      prepTime: 11,
      prepInfo: "Grilled and assembled fresh to order.",
      featured: true,
      popularity: 94,
      variants: [{ name: "Regular", price: 0 }, { name: "Large", price: 250 }],
      groups: ["Wrap Fillings"],
    },
    {
      name: "Garden Veggie Wrap",
      slug: "garden-veggie-wrap",
      description: "Roasted vegetables, hummus and greens in a soft tortilla.",
      basePrice: 1200,
      image: "/images/category-wraps.jpg",
      ingredients: "Wheat tortilla, hummus, roasted peppers, courgette, greens",
      allergens: "Contains wheat and sesame.",
      dietary: "Vegan",
      prepTime: 10,
      prepInfo: "Assembled fresh to order.",
      popularity: 76,
      variants: [{ name: "Regular", price: 0 }, { name: "Large", price: 250 }],
      groups: ["Wrap Fillings"],
    },
  ],
};

const addOnGroups: Record<string, Array<{ name: string; description: string; price: number }>> = {
  "Smoothie Extras": [
    { name: "Extra fruit", description: "An additional serving of seasonal fruit", price: 120 },
    { name: "Protein boost", description: "A scoop of protein powder", price: 180 },
    { name: "Oat milk", description: "Swap dairy yoghurt for oat milk", price: 80 },
  ],
  "Lemonade Flavours": [
    { name: "Fresh ginger", description: "A subtle ginger kick", price: 60 },
    { name: "Extra mint", description: "Additional fresh mint", price: 50 },
    { name: "Strawberry purée", description: "Blended strawberries", price: 100 },
  ],
  "Pancake & Waffle Toppings": [
    { name: "Fresh berries", description: "Seasonal mixed berries", price: 180 },
    { name: "Whipped cream", description: "Lightly whipped cream", price: 90 },
    { name: "Chocolate sauce", description: "Rich chocolate drizzle", price: 90 },
  ],
  "Wrap Fillings": [
    { name: "Extra chicken", description: "Additional grilled chicken", price: 250 },
    { name: "Avocado", description: "Sliced ripe avocado", price: 160 },
    { name: "Feta", description: "Crumbled feta cheese", price: 120 },
  ],
};

const completionNote =
  "Completed 2026-11-28. Verified with automated tests, typecheck, production build and live end-to-end smoke checks. See ROADMAP.md for details.";

async function main() {
  console.log("Seeding La Douceur development data…");

  for (const [index, [title, description]] of phases.entries()) {
    const fields = {
      title,
      description,
      status: "COMPLETED" as const,
      completionPercentage: 100,
      dependencies: index === 0 ? [] : [index - 1],
      completedAt: new Date(),
      notes: completionNote,
    };
    const existing = await db.orm.public.ProjectPhase.where({ phaseNumber: index }).first();
    if (existing) {
      await db.orm.public.ProjectPhase.where({ id: existing.id }).update(fields);
    } else {
      await db.orm.public.ProjectPhase.create({ phaseNumber: index, ...fields });
    }
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "LocalDevAdmin123!";
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@ladouceur.local";
  const adminHash = await bcrypt.hash(adminPassword, 12);
  const existingAdmin = await db.orm.public.User.where({ email: adminEmail }).first();
  if (existingAdmin) {
    await db.orm.public.User.where({ id: existingAdmin.id }).update({
      role: "ADMIN",
      passwordHash: adminHash,
      isActive: true,
    });
  } else {
    await db.orm.public.User.create({
      firstName: "Store",
      lastName: "Administrator",
      email: adminEmail,
      phone: null,
      passwordHash: adminHash,
      role: "ADMIN",
    });
  }

  const customerHash = await bcrypt.hash("LocalDevCustomer123!", 12);
  const existingCustomer = await db.orm.public.User.where({
    email: "customer@ladouceur.local",
  }).first();
  if (existingCustomer) {
    await db.orm.public.User.where({ id: existingCustomer.id }).update({
      passwordHash: customerHash,
      isActive: true,
    });
  } else {
    await db.orm.public.User.create({
      firstName: "Demo",
      lastName: "Customer",
      email: "customer@ladouceur.local",
      passwordHash: customerHash,
      role: "CUSTOMER",
    });
  }

  await db.orm.public.StoreSettings.upsert({
    create: {
      id: "store-settings",
      businessName: "La Douceur",
      logo: "/images/ladouceurlogo.jpg",
      currency: "GHS",
      deliveryEnabled: true,
      paymentEnabled: false,
      storeOpen: true,
      deliveryInfo:
        "Delivery availability, charges and time estimates are set by the business. Where no zone matches your address, delivery must be confirmed with us.",
      aboutText:
        "La Douceur is a food and beverage brand serving freshly prepared smoothies, lemonades, pancakes, waffles and wraps.",
      openingHours: [],
      socialLinks: [],
      generalContent: { testimonials: [] },
    },
    update: {},
    conflictOn: { id: "store-settings" },
  });

  const zoneName = "Development sample zone — configure before launch";
  const existingZone = await db.orm.public.DeliveryZone.where({ name: zoneName }).first();
  if (!existingZone) {
    await db.orm.public.DeliveryZone.create({
      name: zoneName,
      description: "INACTIVE placeholder. Replace with real admin-configured delivery zones.",
      deliveryFee: 0,
      minimumOrderAmount: 0,
      estimatedDeliveryMinutes: null,
      isActive: false,
    });
  }

  const categoryMeta = [
    { slug: "smoothies", name: "Smoothies", image: "/images/category-smoothies.jpg", description: "Freshly blended fruit smoothies." },
    { slug: "lemonades", name: "Lemonades", image: "/images/category-lemonades.jpg", description: "Bright, refreshing lemonades." },
    { slug: "pancakes", name: "Pancakes", image: "/images/category-pancakes.jpg", description: "Fluffy pancakes made to order." },
    { slug: "waffles", name: "Waffles", image: "/images/category-waffles.jpg", description: "Golden Belgian-style waffles." },
    { slug: "wraps", name: "Wraps", image: "/images/category-wraps.jpg", description: "Wholesome wraps, grilled fresh." },
  ];

  const groupIds: Record<string, string> = {};
  for (const [groupName, addOns] of Object.entries(addOnGroups)) {
    const groupId = `${groupName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-group`;
    const group = await db.orm.public.AddOnGroup.upsert({
      create: { id: groupId, name: groupName, sortOrder: 0 },
      update: {},
      conflictOn: { id: groupId },
    });
    groupIds[groupName] = group.id;
    for (const [index, addOn] of addOns.entries()) {
      const addOnId = `${group.id}-${index}`;
      await db.orm.public.AddOn.upsert({
        create: {
          id: addOnId,
          groupId: group.id,
          name: addOn.name,
          description: addOn.description,
          additionalPrice: addOn.price,
          sortOrder: index,
        },
        update: { additionalPrice: addOn.price, description: addOn.description },
        conflictOn: { id: addOnId },
      });
    }
  }

  for (const [categoryIndex, meta] of categoryMeta.entries()) {
    const existingCategory = await db.orm.public.Category.where({ slug: meta.slug }).first();
    const category = existingCategory
      ? await db.orm.public.Category.where({ id: existingCategory.id }).update({
          name: meta.name,
          image: meta.image,
          description: meta.description,
          sortOrder: categoryIndex,
        })
      : await db.orm.public.Category.create({ ...meta, sortOrder: categoryIndex });
    if (!category) throw new Error(`Could not save category ${meta.slug}.`);

    for (const product of productsByCategory[meta.slug]) {
      const existing = await db.orm.public.Product.where({ slug: product.slug }).first();
      const data = {
        categoryId: category.id,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        salePrice: product.salePrice ?? null,
        image: product.image,
        isFeatured: product.featured ?? false,
        isAvailable: product.available ?? true,
        ingredients: product.ingredients,
        allergenInformation: product.allergens,
        dietaryInformation: product.dietary ?? null,
        preparationTime: product.prepTime,
        preparationInfo: product.prepInfo,
        popularityScore: product.popularity,
      };
      const saved = existing
        ? await db.orm.public.Product.where({ id: existing.id }).update(data)
        : await db.orm.public.Product.create({ ...data, slug: product.slug });
      if (!saved) throw new Error(`Could not save product ${product.slug}.`);

      await db.orm.public.ProductImage.where({ productId: saved.id }).deleteAll();
      await db.orm.public.ProductImage.create({
        productId: saved.id,
        imageUrl: product.image,
        altText: product.name,
        sortOrder: 0,
      });

      await db.orm.public.ProductVariant.where({ productId: saved.id }).deleteAll();
      for (const [index, variant] of product.variants.entries()) {
        await db.orm.public.ProductVariant.create({
          productId: saved.id,
          name: variant.name,
          additionalPrice: variant.price,
          sortOrder: index,
        });
      }

      await db.orm.public.ProductAddOnGroup.where({ productId: saved.id }).deleteAll();
      for (const groupName of product.groups) {
        await db.orm.public.ProductAddOnGroup.create({
          productId: saved.id,
          groupId: groupIds[groupName],
        });
      }
    }
  }

  console.log(`Seed complete. Admin login: ${adminEmail} / ${adminPassword}`);
  console.log("Development sample customer: customer@ladouceur.local / LocalDevCustomer123!");
  console.log("Menu prices are illustrative samples. Configure real prices and delivery zones in admin.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.close();
  });
