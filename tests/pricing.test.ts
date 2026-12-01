import { describe, expect, it } from "vitest";
import { priceCart, type RawCartItem } from "@/lib/pricing";

function fakeClient(products: unknown[]) {
  const chain = {
    where: () => chain,
    include: () => chain,
    all: async () => products,
  };
  return {
    public: { Product: chain },
  } as unknown as Parameters<typeof priceCart>[1];
}

const product = {
  id: "p1",
  name: "Berry Smoothie",
  slug: "berry-smoothie",
  image: "/images/category-smoothies.jpg",
  isAvailable: true,
  archivedAt: null,
  basePrice: 800,
  salePrice: 700,
  variants: [
    { id: "v1", name: "Large", additionalPrice: 150, isAvailable: true },
    { id: "v2", name: "Small", additionalPrice: 0, isAvailable: false },
  ],
  addOnGroups: [
    {
      group: {
        isAvailable: true,
        addOns: [
          { id: "a1", name: "Extra fruit", additionalPrice: 100, isAvailable: true },
          { id: "a2", name: "Removed extra", additionalPrice: 50, isAvailable: false },
        ],
      },
    },
  ],
};

function item(overrides: Partial<RawCartItem> = {}): RawCartItem {
  return {
    id: "c1",
    productId: "p1",
    variantId: "v1",
    quantity: 2,
    selectedAddOns: ["a1"],
    ...overrides,
  };
}

describe("priceCart", () => {
  it("returns zero totals for an empty cart", async () => {
    const result = await priceCart([], fakeClient([]));
    expect(result).toMatchObject({ subtotal: 0, itemCount: 0, hasErrors: false, issues: [] });
  });

  it("calculates from database prices and ignores client-supplied prices", async () => {
    const tampered = { ...item(), unitPrice: 1, price: 1, lineTotal: 1 } as unknown as RawCartItem;
    const result = await priceCart([tampered], fakeClient([product]));

    expect(result.items[0]).toMatchObject({
      unitPrice: 950,
      lineTotal: 1900,
      available: true,
      addOnNames: ["Extra fruit"],
      variantName: "Large",
    });
    expect(result.subtotal).toBe(1900);
    expect(result.itemCount).toBe(2);
    expect(result.hasErrors).toBe(false);
  });

  it("deduplicates repeated add-on ids", async () => {
    const result = await priceCart([item({ selectedAddOns: ["a1", "a1", "a1"] })], fakeClient([product]));
    expect(result.items[0].unitPrice).toBe(950);
    expect(result.items[0].addOnNames).toEqual(["Extra fruit"]);
  });

  it("flags unknown or unavailable add-ons and excludes the line from totals", async () => {
    const unknown = await priceCart([item({ selectedAddOns: ["unknown"] })], fakeClient([product]));
    expect(unknown.hasErrors).toBe(true);
    expect(unknown.items[0].available).toBe(false);
    expect(unknown.items[0].lineTotal).toBe(0);
    expect(unknown.subtotal).toBe(0);

    const unavailable = await priceCart([item({ selectedAddOns: ["a2"] })], fakeClient([product]));
    expect(unavailable.hasErrors).toBe(true);
    expect(unavailable.subtotal).toBe(0);
  });

  it("flags unavailable products, archived products and unavailable variants", async () => {
    const unavailableProduct = await priceCart([item()], fakeClient([{ ...product, isAvailable: false }]));
    expect(unavailableProduct.hasErrors).toBe(true);
    expect(unavailableProduct.items[0].issue).toContain("currently unavailable");

    const archivedProduct = await priceCart([item()], fakeClient([{ ...product, archivedAt: new Date() }]));
    expect(archivedProduct.hasErrors).toBe(true);
    expect(archivedProduct.items[0].lineTotal).toBe(0);

    const unavailableVariant = await priceCart([item({ variantId: "v2" })], fakeClient([product]));
    expect(unavailableVariant.hasErrors).toBe(true);
    expect(unavailableVariant.items[0].variantName).toBeNull();
    expect(unavailableVariant.subtotal).toBe(0);
  });
});
