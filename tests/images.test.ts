import { describe, expect, it } from "vitest";
import { safeImageSrc } from "@/lib/images";

describe("safeImageSrc", () => {
  it("accepts local image paths", () => {
    expect(safeImageSrc("/images/ladouceurlogo.jpg")).toBe("/images/ladouceurlogo.jpg");
  });

  it("accepts http(s) URLs", () => {
    expect(safeImageSrc("https://example.com/logo.png")).toBe("https://example.com/logo.png");
  });

  it("rejects protocol-relative and non-http schemes", () => {
    expect(safeImageSrc("//example.com/logo.png")).toBeNull();
    expect(safeImageSrc("javascript:alert(1)")).toBeNull();
    expect(safeImageSrc("data:image/png;base64,abc")).toBeNull();
  });

  it("treats empty values as unset", () => {
    expect(safeImageSrc(null)).toBeNull();
    expect(safeImageSrc("   ")).toBeNull();
  });
});
