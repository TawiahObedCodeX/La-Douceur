import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

type DbClient = PrismaClientLike | Prisma.TransactionClient;
type PrismaClientLike = typeof db;

export type RawCartItem = {
  id: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  selectedAddOns: unknown;
};

export type PricedItem = {
  id: string;
  productId: string;
  productName: string;
  slug: string;
  image: string | null;
  quantity: number;
  variantId: string | null;
  variantName: string | null;
  addOnNames: string[];
  unitPrice: number;
  lineTotal: number;
  available: boolean;
  issue: string | null;
};

export type PricingResult = {
  items: PricedItem[];
  subtotal: number;
  itemCount: number;
  issues: string[];
  hasErrors: boolean;
};

function parseAddOnIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string" && id.length > 0))];
}

/**
 * Server-side price calculation. Prices always come from the database; values submitted
 * by a client are never accepted. Invalid/unavailable items are flagged and excluded from totals.
 */
export async function priceCart(items: RawCartItem[], client: DbClient = db): Promise<PricingResult> {
  if (items.length === 0) {
    return { items: [], subtotal: 0, itemCount: 0, issues: [], hasErrors: false };
  }

  const productIds = [...new Set(items.map((item) => item.productId))];
  const products = await client.product.findMany({
    where: { id: { in: productIds } },
    include: {
      variants: true,
      addOnGroups: { include: { group: { include: { addOns: true } } } },
    },
  });
  const productMap = new Map(products.map((product) => [product.id, product]));

  const priced: PricedItem[] = [];
  const issues: string[] = [];

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product || product.archivedAt) {
      issues.push("An item in your cart is no longer available.");
      priced.push({
        id: item.id,
        productId: item.productId,
        productName: "Unavailable item",
        slug: "",
        image: null,
        quantity: item.quantity,
        variantId: item.variantId,
        variantName: null,
        addOnNames: [],
        unitPrice: 0,
        lineTotal: 0,
        available: false,
        issue: "This product is no longer available.",
      });
      continue;
    }

    const issueList: string[] = [];
    if (!product.isAvailable) issueList.push(`${product.name} is currently unavailable.`);

    let variantName: string | null = null;
    let variantPrice = 0;
    if (item.variantId) {
      const variant = product.variants.find((candidate) => candidate.id === item.variantId);
      if (!variant || !variant.isAvailable) {
        issueList.push("The selected option is no longer available.");
      } else {
        variantName = variant.name;
        variantPrice = variant.additionalPrice;
      }
    }

    const addOnIds = parseAddOnIds(item.selectedAddOns);
    const allowedAddOns = product.addOnGroups
      .filter((link) => link.group.isAvailable)
      .flatMap((link) => link.group.addOns.filter((addOn) => addOn.isAvailable));
    let addOnPrice = 0;
    const addOnNames: string[] = [];
    for (const addOnId of addOnIds) {
      const addOn = allowedAddOns.find((candidate) => candidate.id === addOnId);
      if (!addOn) {
        issueList.push("One of the selected extras is no longer available.");
        continue;
      }
      addOnPrice += addOn.additionalPrice;
      addOnNames.push(addOn.name);
    }

    const unitPrice = (product.salePrice ?? product.basePrice) + variantPrice + addOnPrice;
    const hasIssue = issueList.length > 0;
    if (hasIssue) issues.push(...issueList);

    priced.push({
      id: item.id,
      productId: item.productId,
      productName: product.name,
      slug: product.slug,
      image: product.image,
      quantity: item.quantity,
      variantId: item.variantId,
      variantName,
      addOnNames,
      unitPrice,
      lineTotal: hasIssue ? 0 : unitPrice * item.quantity,
      available: !hasIssue,
      issue: hasIssue ? issueList.join(" ") : null,
    });
  }

  const subtotal = priced.reduce((sum, item) => sum + item.lineTotal, 0);
  const itemCount = priced.filter((item) => item.available).reduce((sum, item) => sum + item.quantity, 0);

  return {
    items: priced,
    subtotal,
    itemCount,
    issues: [...new Set(issues)],
    hasErrors: issues.length > 0,
  };
}

export async function validateCartSelection(input: {
  productId: string;
  variantId?: string | null;
  addOnIds: string[];
}) {
  const product = await db.product.findUnique({
    where: { id: input.productId },
    include: {
      variants: true,
      addOnGroups: { include: { group: { include: { addOns: true } } } },
    },
  });
  if (!product || product.archivedAt || !product.isAvailable) {
    return { ok: false as const, error: "This product is not available." };
  }

  if (input.variantId) {
    const variant = product.variants.find((candidate) => candidate.id === input.variantId);
    if (!variant || !variant.isAvailable) {
      return { ok: false as const, error: "The selected option is not available." };
    }
  }

  const ids = [...new Set(input.addOnIds)];
  const allowed = product.addOnGroups
    .filter((link) => link.group.isAvailable)
    .flatMap((link) => link.group.addOns.filter((addOn) => addOn.isAvailable));
  if (ids.some((id) => !allowed.some((addOn) => addOn.id === id))) {
    return { ok: false as const, error: "One or more selected extras are not valid for this product." };
  }

  return { ok: true as const };
}
