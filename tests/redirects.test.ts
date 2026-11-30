import { describe, expect, it } from "vitest";
import { safeNextPath, withNext } from "@/lib/redirects";

describe("post-authentication return paths", () => {
  it("keeps valid internal product paths", () => {
    expect(safeNextPath("/products/berry-bloom-smoothie")).toBe("/products/berry-bloom-smoothie");
  });

  it("keeps query strings on internal paths", () => {
    expect(safeNextPath("/menu?category=smoothies")).toBe("/menu?category=smoothies");
  });

  it("rejects external and protocol-relative URLs", () => {
    expect(safeNextPath("https://example.com")).toBe("");
    expect(safeNextPath("//example.com")).toBe("");
  });

  it("rejects backslash tricks and control characters", () => {
    expect(safeNextPath("/\\example.com")).toBe("");
    expect(safeNextPath("/products/%5Cexample.com")).toBe("");
    expect(safeNextPath("/products/\n")).toBe("");
  });

  it("encodes the return path in auth links", () => {
    expect(withNext("/account/login", "/products/berry-bloom-smoothie")).toBe(
      "/account/login?next=%2Fproducts%2Fberry-bloom-smoothie",
    );
  });
});
