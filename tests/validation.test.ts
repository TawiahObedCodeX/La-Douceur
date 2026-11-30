import { describe, expect, it } from "vitest";
import {
  cartAddSchema,
  checkoutSchema,
  firstZodError,
  registerSchema,
  settingsSchema,
} from "@/lib/validation";

const address = {
  recipientName: "Ada Lovelace",
  recipientPhone: "1234567",
  region: "Central",
  city: "Springfield",
  area: "Downtown",
  street: "Main Street",
  houseNumber: "12",
  landmark: "",
  deliveryInstructions: "",
};

const checkout = {
  ...address,
  customerFirstName: "Ada",
  customerLastName: "Lovelace",
  customerEmail: "ADA@example.com",
  customerPhone: "1234567",
  saveAddress: false,
};

describe("checkoutSchema", () => {
  it("accepts a complete manual address with no coordinates", () => {
    const parsed = checkoutSchema.parse(checkout);
    expect(parsed.customerEmail).toBe("ada@example.com");
    expect(parsed.latitude).toBeUndefined();
    expect(parsed.longitude).toBeUndefined();
  });

  it("accepts coordinates only when both are present", () => {
    const parsed = checkoutSchema.parse({ ...checkout, latitude: 9.1, longitude: 38.7 });
    expect(parsed).toMatchObject({ latitude: 9.1, longitude: 38.7 });

    const result = checkoutSchema.safeParse({ ...checkout, latitude: 9.1 });
    expect(result.success).toBe(false);
    if (!result.success) expect(firstZodError(result.error)).toContain("together");
  });
});

describe("cart schemas", () => {
  it("defaults optional cart add fields", () => {
    expect(cartAddSchema.parse({ productId: "p1" })).toEqual({
      productId: "p1",
      addOnIds: [],
      quantity: 1,
    });
    expect(cartAddSchema.safeParse({ productId: "p1", quantity: 0 }).success).toBe(false);
    expect(cartAddSchema.safeParse({ productId: "p1", quantity: 51 }).success).toBe(false);
  });
});

describe("registerSchema", () => {
  it("normalizes email and enforces password length", () => {
    const parsed = registerSchema.parse({
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ADA@example.com",
      password: "long-enough",
    });
    expect(parsed.email).toBe("ada@example.com");
    expect(registerSchema.safeParse({
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      password: "short",
    }).success).toBe(false);
  });
});

describe("settingsSchema", () => {
  it("requires valid social URLs", () => {
    const valid = settingsSchema.safeParse({
      businessName: "La Douceur",
      socialLinks: [{ label: "Instagram", url: "https://example.com" }],
    });
    expect(valid.success).toBe(true);

    const invalid = settingsSchema.safeParse({
      businessName: "La Douceur",
      socialLinks: [{ label: "Instagram", url: "not-a-url" }],
    });
    expect(invalid.success).toBe(false);
  });
});
