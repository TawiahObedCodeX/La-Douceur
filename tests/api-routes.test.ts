import { describe, expect, it } from "vitest";

type RouteCase = {
  path: string;
  load: () => Promise<unknown>;
  methods: string[];
};

const routes: RouteCase[] = [
  { path: "auth/login", load: () => import("@/app/api/auth/login/route"), methods: ["POST"] },
  { path: "auth/register", load: () => import("@/app/api/auth/register/route"), methods: ["POST"] },
  { path: "auth/logout", load: () => import("@/app/api/auth/logout/route"), methods: ["POST"] },
  { path: "cart", load: () => import("@/app/api/cart/route"), methods: ["GET"] },
  { path: "cart/items", load: () => import("@/app/api/cart/items/route"), methods: ["POST"] },
  { path: "cart/items/[itemId]", load: () => import("@/app/api/cart/items/[itemId]/route"), methods: ["PATCH", "DELETE"] },
  { path: "checkout", load: () => import("@/app/api/checkout/route"), methods: ["POST"] },
  { path: "orders/reorder", load: () => import("@/app/api/orders/reorder/route"), methods: ["POST"] },
  { path: "location/geocode", load: () => import("@/app/api/location/geocode/route"), methods: ["POST"] },
  { path: "admin/products", load: () => import("@/app/api/admin/products/route"), methods: ["GET", "POST"] },
  { path: "admin/categories", load: () => import("@/app/api/admin/categories/route"), methods: ["GET", "POST"] },
  { path: "admin/orders/[id]", load: () => import("@/app/api/admin/orders/[id]/route"), methods: ["GET", "PATCH"] },
  { path: "admin/customers", load: () => import("@/app/api/admin/customers/route"), methods: ["GET"] },
  { path: "admin/delivery-zones", load: () => import("@/app/api/admin/delivery-zones/route"), methods: ["GET", "POST"] },
  { path: "admin/settings", load: () => import("@/app/api/admin/settings/route"), methods: ["GET", "PATCH"] },
  { path: "admin/chatbot", load: () => import("@/app/api/admin/chatbot/route"), methods: ["GET", "PATCH"] },
  { path: "chatbot", load: () => import("@/app/api/chatbot/route"), methods: ["GET", "POST"] },
  { path: "chatbot/feedback", load: () => import("@/app/api/chatbot/feedback/route"), methods: ["POST"] },
  { path: "admin/uploads", load: () => import("@/app/api/admin/uploads/route"), methods: ["POST"] },
  { path: "uploads/[name]", load: () => import("@/app/api/uploads/[name]/route"), methods: ["GET"] },
  { path: "admin/phases", load: () => import("@/app/api/admin/phases/route"), methods: ["GET", "PATCH"] },
];

describe("API route modules", () => {
  it("loads every critical route and exposes its HTTP handlers", async () => {
    for (const route of routes) {
      const module = (await route.load()) as Record<string, unknown>;
      for (const method of route.methods) {
        expect(typeof module[method], `${route.path} ${method}`).toBe("function");
      }
    }
  }, 20_000);
});
