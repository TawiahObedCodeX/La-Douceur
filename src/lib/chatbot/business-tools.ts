import { z } from "zod";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import type { ChatSession } from "@/lib/chatbot/types";

export type ToolSession = ChatSession;

export type ToolProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: string | null;
  categorySlug: string | null;
  price: number;
  basePrice: number;
  salePrice: number | null;
  isAvailable: boolean;
  isFeatured: boolean;
  ingredients: string | null;
  allergenInformation: string | null;
  dietaryInformation: string | null;
  preparationTime: number | null;
  preparationInfo: string | null;
  variants: Array<{ id: string; name: string; additionalPrice: number; isAvailable: boolean }>;
};

type CatalogCache = { at: number; products: ToolProduct[] };
let catalogCache: CatalogCache | null = null;
const CATALOG_CACHE_MS = 10_000;

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
}

export async function getCatalog(): Promise<ToolProduct[]> {
  if (catalogCache && Date.now() - catalogCache.at < CATALOG_CACHE_MS) {
    return catalogCache.products;
  }

  const products = await db.orm.public.Product.where({})
    .include("category")
    .include("variants", (variants) =>
      variants.where({ isAvailable: true }).orderBy((variant) => variant.sortOrder.asc()),
    )
    .all();

  const mapped = products
    .filter((product) => !product.archivedAt)
    .map((product) => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category?.name ?? null,
      categorySlug: product.category?.slug ?? null,
      price: product.salePrice ?? product.basePrice,
      basePrice: product.basePrice,
      salePrice: product.salePrice,
      isAvailable: product.isAvailable,
      isFeatured: product.isFeatured,
      ingredients: product.ingredients,
      allergenInformation: product.allergenInformation,
      dietaryInformation: product.dietaryInformation,
      preparationTime: product.preparationTime,
      preparationInfo: product.preparationInfo,
      variants: product.variants.map((variant) => ({
        id: variant.id,
        name: variant.name,
        additionalPrice: variant.additionalPrice,
        isAvailable: variant.isAvailable,
      })),
    }));

  catalogCache = { at: Date.now(), products: mapped };
  return mapped;
}

export function clearCatalogCache() {
  catalogCache = null;
}

function matchProduct(products: ToolProduct[], query: string) {
  const term = normalize(query).trim();
  if (!term) return undefined;
  const exact =
    products.find((product) => normalize(product.name) === term) ??
    products.find((product) => product.slug === term) ??
    products.find((product) => normalize(product.name).includes(term)) ??
    products.find((product) => term.includes(normalize(product.name)));
  return exact;
}

export function canViewOrderForAccount(orderUserId: string | null, sessionUserId: string | null | undefined) {
  if (orderUserId == null) return true;
  return Boolean(sessionUserId && sessionUserId === orderUserId);
}

const searchSchema = z
  .object({
    query: z.string().trim().max(120).optional(),
    category: z.string().trim().max(80).optional(),
    maxPriceMinor: z.number().int().min(0).max(100_000_000).optional(),
    includeUnavailable: z.boolean().optional(),
  })
  .strict();

const productSchema = z.object({ name: z.string().trim().min(1).max(160) }).strict();
const availabilitySchema = z.object({ name: z.string().trim().min(1).max(160) }).strict();
const deliverySchema = z.object({ area: z.string().trim().max(160).optional() }).strict();
const orderStatusSchema = z
  .object({ trackingToken: z.string().trim().min(16).max(200).optional() })
  .strict();

export type ProductSummary = {
  name: string;
  slug: string;
  category: string | null;
  price: number;
  available: boolean;
  description: string;
  featured: boolean;
  url: string;
};

function summarize(product: ToolProduct): ProductSummary {
  return {
    name: product.name,
    slug: product.slug,
    category: product.category,
    price: product.price,
    available: product.isAvailable,
    description: product.description,
    featured: product.isFeatured,
    url: `/products/${product.slug}`,
  };
}

export async function searchProducts(input: z.infer<typeof searchSchema>) {
  const parsed = searchSchema.parse(input);
  const all = await getCatalog();
  const category = parsed.category ? normalize(parsed.category) : null;
  const query = parsed.query ? normalize(parsed.query) : null;

  const matches = all.filter((product) => {
    if (!parsed.includeUnavailable && !product.isAvailable) return false;
    if (category) {
      const haystack = `${normalize(product.category ?? "")} ${normalize(product.categorySlug ?? "")} ${normalize(product.name)} ${normalize(product.description)}`;
      if (!haystack.includes(category)) return false;
    }
    if (parsed.maxPriceMinor != null && product.price > parsed.maxPriceMinor) return false;
    if (query) {
      const haystack = `${normalize(product.name)} ${normalize(product.description)} ${normalize(product.category ?? "")} ${normalize(product.ingredients ?? "")}`;
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  return {
    count: matches.length,
    products: matches.slice(0, 10).map(summarize),
    note:
      matches.length === 0
        ? "No products matched that search in the current catalogue."
        : undefined,
  };
}

export async function getProductDetails(input: z.infer<typeof productSchema>) {
  const parsed = productSchema.parse(input);
  const all = await getCatalog();
  const product = matchProduct(all, parsed.name);
  if (!product) {
    return {
      found: false,
      message: "No matching product was found in the current catalogue. Never invent product details.",
    };
  }

  const record = await db.orm.public.Product.where({ id: product.id })
    .include("addOnGroups", (links) =>
      links
        .where((link) => link.group.some({ isAvailable: true }))
        .include("group", (group) =>
          group.include("addOns", (addOns) =>
            addOns.where({ isAvailable: true }).orderBy((addOn) => addOn.sortOrder.asc()),
          ),
        ),
    )
    .first();

  const addOns =
    record?.addOnGroups.flatMap((link) => {
      const group = link.group;
      if (!group) return [];
      return group.addOns.map((addOn) => ({
        group: group.name,
        name: addOn.name,
        additionalPrice: addOn.additionalPrice,
      }));
    }) ?? [];

  return {
    found: true,
    product: {
      ...summarize(product),
      basePrice: product.basePrice,
      salePrice: product.salePrice,
      ingredients: product.ingredients,
      allergenInformation: product.allergenInformation,
      dietaryInformation: product.dietaryInformation,
      preparationTime: product.preparationTime,
      preparationInfo: product.preparationInfo,
      variants: product.variants.map((variant) => ({
        name: variant.name,
        additionalPrice: variant.additionalPrice,
        available: variant.isAvailable,
      })),
      addOns,
    },
    dataNotes: [
      product.ingredients ? null : "Ingredient information is not recorded for this product.",
      product.allergenInformation
        ? null
        : "Allergen information is not recorded. Never guarantee that this product is allergen-free.",
      product.dietaryInformation ? null : "Dietary information is not recorded for this product.",
    ].filter(Boolean),
  };
}

export async function getCategories() {
  const [categories, catalog] = await Promise.all([
    db.orm.public.Category.where({ isActive: true }).orderBy((category) => category.sortOrder.asc()).all(),
    getCatalog(),
  ]);

  return {
    categories: categories.map((category) => ({
      name: category.name,
      slug: category.slug,
      description: category.description,
      productCount: catalog.filter((product) => product.categorySlug === category.slug).length,
      availableProductCount: catalog.filter(
        (product) => product.categorySlug === category.slug && product.isAvailable,
      ).length,
      url: `/menu?category=${encodeURIComponent(category.slug)}`,
    })),
  };
}

export async function checkProductAvailability(input: z.infer<typeof availabilitySchema>) {
  const parsed = availabilitySchema.parse(input);
  const product = matchProduct(await getCatalog(), parsed.name);
  if (!product) {
    return {
      found: false,
      available: false,
      message: "That product is not in the current catalogue.",
    };
  }
  return {
    found: true,
    name: product.name,
    slug: product.slug,
    available: product.isAvailable,
    message: product.isAvailable
      ? "This product is currently available to order."
      : "This product is currently marked as unavailable. Do not present it as orderable.",
  };
}

export async function getDeliveryInformation(input: z.infer<typeof deliverySchema> = {}) {
  const parsed = deliverySchema.parse(input);
  const [settings, zones] = await Promise.all([
    getSettings(),
    db.orm.public.DeliveryZone.where({ isActive: true }).orderBy((zone) => zone.name.asc()).all(),
  ]);

  if (!settings.deliveryEnabled) {
    return {
      deliveryEnabled: false,
      zones: [],
      message: "Delivery is currently unavailable according to the store configuration.",
    };
  }

  const summarized = zones.map((zone) => {
    const rules = (zone.rules ?? {}) as { keywords?: string[] };
    return {
      name: zone.name,
      description: zone.description,
      fee: zone.deliveryFee,
      minimumOrderAmount: zone.minimumOrderAmount,
      freeDeliveryThreshold: zone.freeDeliveryThreshold,
      estimatedDeliveryMinutes: zone.estimatedDeliveryMinutes,
      estimatedDeliveryMaxMinutes: zone.estimatedDeliveryMaxMinutes,
      keywords: Array.isArray(rules.keywords) ? rules.keywords : [],
    };
  });

  if (summarized.length === 0) {
    return {
      deliveryEnabled: true,
      zones: [],
      matchedZone: null,
      message:
        "Delivery is enabled, but no active delivery zones or charges have been configured yet. Delivery availability and charges require confirmation from the team.",
    };
  }

  const area = parsed.area ? normalize(parsed.area) : null;
  const matchedZone = area
    ? summarized.find((zone) => {
        const haystack = `${normalize(zone.name)} ${normalize(zone.description ?? "")} ${zone.keywords
          .map((keyword) => normalize(keyword))
          .join(" ")}`;
        return haystack.includes(area);
      }) ?? null
    : null;

  return {
    deliveryEnabled: true,
    zones: summarized,
    matchedZone,
    message:
      area && !matchedZone
        ? "No active delivery zone matches that area in the current configuration. Do not invent a fee; ask the customer to contact the team for confirmation."
        : undefined,
  };
}

export async function getStoreInformation() {
  const settings = await getSettings();
  return {
    businessName: settings.businessName,
    contactEmail: settings.contactEmail,
    contactPhone: settings.contactPhone,
    address: settings.address,
    openingHours: settings.openingHours,
    aboutText: settings.aboutText,
    deliveryInfo: settings.deliveryInfo,
    storeOpen: settings.storeOpen,
    deliveryEnabled: settings.deliveryEnabled,
    onlinePaymentEnabled: settings.paymentEnabled,
    currency: settings.currency,
    socialLinks: settings.socialLinks,
    contactUrl: "/contact",
    menuUrl: "/menu",
  };
}

function safeOrderSummary(
  order: {
    id: string;
    orderNumber: string;
    orderStatus: string;
    paymentStatus: string;
    totalAmount: number;
    createdAt: Date;
    items: Array<{ productNameSnapshot: string; quantity: number; lineTotal: number }>;
    statusHistory?: Array<{ newStatus: string; createdAt: Date }>;
    deliveryZoneNameSnapshot?: string | null;
  },
  currency: string,
  audience: "account" | "tracking",
) {
  return {
    orderNumber: order.orderNumber,
    status: order.orderStatus,
    paymentStatus: order.paymentStatus,
    total: order.totalAmount,
    currency,
    createdAt: order.createdAt.toISOString(),
    deliveryZone: order.deliveryZoneNameSnapshot ?? null,
    items: order.items.map((item) => ({
      name: item.productNameSnapshot,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    timeline: (order.statusHistory ?? []).map((entry) => ({
      status: entry.newStatus,
      at: entry.createdAt.toISOString(),
    })),
    url: audience === "account" ? `/account/orders/${order.id}` : "/orders/track",
  };
}

export async function getCustomerOrders(session: ToolSession) {
  if (!session) {
    return {
      authenticated: false,
      orders: [],
      message:
        "The customer is not signed in. Do not expose any account order history. Use the secure tracking reference instead.",
    };
  }

  const settings = await getSettings();
  const orders = await db.orm.public.Order.where({ userId: session.sub })
    .orderBy((order) => order.createdAt.desc())
    .include("items")
    .limit(5)
    .all();

  return {
    authenticated: true,
    orders: orders.map((order) => safeOrderSummary(order, settings.currency, "account")),
  };
}

export async function getOrderStatus(
  input: z.infer<typeof orderStatusSchema>,
  session: ToolSession,
) {
  const parsed = orderStatusSchema.parse(input);
  const settings = await getSettings();

  if (parsed.trackingToken) {
    const order = await db.orm.public.Order.where({ trackingToken: parsed.trackingToken })
      .include("items")
      .include("statusHistory", (history) => history.orderBy((entry) => entry.createdAt.asc()))
      .first();

    if (!order) {
      return {
        authorized: false,
        found: false,
        message:
          "That tracking reference was not recognised. Ask the customer to check the reference from their confirmation page.",
      };
    }

    if (!canViewOrderForAccount(order.userId, session?.sub)) {
      return {
        authorized: false,
        found: false,
        message:
          "This order belongs to an account. Please sign in to the matching account or use the secure tracking process to view it.",
      };
    }

    return {
      authorized: true,
      found: true,
      order: safeOrderSummary(order, settings.currency, "tracking"),
    };
  }

  if (!session) {
    return {
      authorized: false,
      found: false,
      message:
        "A secure tracking reference is required. Order numbers alone are not enough to view an order. Direct the customer to /orders/track.",
      trackingUrl: "/orders/track",
    };
  }

  const order = await db.orm.public.Order.where({ userId: session.sub })
    .orderBy((created) => created.createdAt.desc())
    .include("items")
    .include("statusHistory", (history) => history.orderBy((entry) => entry.createdAt.asc()))
    .first();

  if (!order) {
    return {
      authorized: true,
      found: false,
      message: "This customer has no orders on their account yet.",
      menuUrl: "/menu",
    };
  }

  return {
    authorized: true,
    found: true,
    order: safeOrderSummary(order, settings.currency, "account"),
  };
}

export function getOrderingGuidance() {
  return {
    steps: [
      "Browse the menu at /menu and choose a product.",
      "Select any available option, size or extras on the product page.",
      "Add the item to the cart and adjust quantities if needed.",
      "Open the cart at /cart and continue to checkout.",
      "Provide your name, contact details and delivery address.",
      "Choose the matching delivery zone if one is offered, then submit the order.",
      "Keep the tracking reference shown on the confirmation page.",
    ],
    links: {
      menu: "/menu",
      cart: "/cart",
      checkout: "/checkout",
      tracking: "/orders/track",
    },
    paymentNote:
      "Online payment is not currently enabled. Submitting an order does not mean it has been paid; the team confirms payment arrangements.",
  };
}

export const TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "search_products",
      description:
        "Search La Douceur's current catalogue. Use this for product names, categories, prices and availability.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Product name or keyword." },
          category: { type: "string", description: "Category name or slug, e.g. smoothies." },
          maxPriceMinor: {
            type: "integer",
            description: "Maximum price in the smallest currency unit (e.g. pesewas).",
          },
          includeUnavailable: { type: "boolean", description: "Include unavailable products." },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_product_details",
      description:
        "Get live details for one product, including price, availability, options, extras, ingredients and recorded allergen information.",
      parameters: {
        type: "object",
        properties: { name: { type: "string", description: "Product name or slug." } },
        required: ["name"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_categories",
      description: "List active menu categories with product counts and menu links.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function",
    function: {
      name: "check_product_availability",
      description: "Check whether a product is currently orderable. Never guess availability.",
      parameters: {
        type: "object",
        properties: { name: { type: "string", description: "Product name or slug." } },
        required: ["name"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_delivery_information",
      description:
        "Get configured delivery zones, fees, minimum orders and estimates. Never invent delivery charges.",
      parameters: {
        type: "object",
        properties: { area: { type: "string", description: "Optional customer area." } },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_store_information",
      description: "Get configured contact details, opening hours, address and business information.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function",
    function: {
      name: "get_customer_orders",
      description:
        "Get the signed-in customer's own recent orders. Never returns another customer's data.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
  {
    type: "function",
    function: {
      name: "get_order_status",
      description:
        "Look up a verified order using a secure tracking reference, or the signed-in customer's latest order. Order numbers alone are not sufficient.",
      parameters: {
        type: "object",
        properties: {
          trackingToken: {
            type: "string",
            description: "Secure tracking reference supplied by the customer. Never invent one.",
          },
        },
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_ordering_guidance",
      description: "Explain how to browse, add items to the cart, check out and track an order.",
      parameters: { type: "object", properties: {}, additionalProperties: false },
    },
  },
] as const;

export const TOOL_NAMES = TOOL_DEFINITIONS.map((tool) => tool.function.name);

export type ToolName = (typeof TOOL_DEFINITIONS)[number]["function"]["name"];

export function createBusinessTools(session: ToolSession) {
  return {
    searchProducts,
    getProductDetails,
    getCategories,
    checkProductAvailability,
    getDeliveryInformation,
    getStoreInformation,
    getCustomerOrders: () => getCustomerOrders(session),
    getOrderStatus: (input: z.infer<typeof orderStatusSchema> = {}) => getOrderStatus(input, session),
    getOrderingGuidance,
  };
}

export type BusinessTools = ReturnType<typeof createBusinessTools>;

/** Every model-requested tool call passes through this allowlist and schema validation. */
export async function executeTool(name: string, rawArguments: unknown, session: ToolSession) {
  if (!TOOL_NAMES.includes(name as ToolName)) {
    return { error: "That tool is not available." };
  }

  let args: unknown = rawArguments;
  if (typeof rawArguments === "string") {
    if (rawArguments.length > 4000) return { error: "Invalid tool arguments." };
    try {
      args = JSON.parse(rawArguments || "{}");
    } catch {
      return { error: "Invalid tool arguments." };
    }
  }

  try {
    switch (name) {
      case "search_products":
        return await searchProducts(args as z.infer<typeof searchSchema>);
      case "get_product_details":
        return await getProductDetails(args as z.infer<typeof productSchema>);
      case "get_categories":
        return await getCategories();
      case "check_product_availability":
        return await checkProductAvailability(args as z.infer<typeof availabilitySchema>);
      case "get_delivery_information":
        return await getDeliveryInformation(args as z.infer<typeof deliverySchema>);
      case "get_store_information":
        return await getStoreInformation();
      case "get_customer_orders":
        return await getCustomerOrders(session);
      case "get_order_status":
        return await getOrderStatus(args as z.infer<typeof orderStatusSchema>, session);
      case "get_ordering_guidance":
        return getOrderingGuidance();
      default:
        return { error: "That tool is not available." };
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { error: "Invalid tool arguments." };
    }
    console.error("Chatbot tool failed:", error);
    return { error: "The requested business information is temporarily unavailable." };
  }
}
