import { describe, expect, it } from "vitest";
import {
  hasImageSignature,
  isSafeUploadedImageName,
  productImageExtension,
  uploadedImageContentType,
  uploadedImagePath,
} from "@/lib/uploads";

describe("uploaded image helpers", () => {
  it("maps supported image types to safe extensions", () => {
    expect(productImageExtension("image/jpeg")).toBe("jpg");
    expect(productImageExtension("image/png")).toBe("png");
    expect(productImageExtension("image/webp")).toBe("webp");
    expect(productImageExtension("image/gif")).toBe("gif");
    expect(productImageExtension("text/html")).toBeNull();
  });

  it("only accepts generated flat file names", () => {
    expect(isSafeUploadedImageName("1730000000000-uuid.jpg")).toBe(true);
    expect(isSafeUploadedImageName("image.png")).toBe(true);
    expect(isSafeUploadedImageName("../secret.jpg")).toBe(false);
    expect(isSafeUploadedImageName("nested/image.jpg")).toBe(false);
    expect(isSafeUploadedImageName("image.svg")).toBe(false);
  });

  it("serves uploaded files through the API route", () => {
    expect(uploadedImagePath("image.webp")).toBe("/api/uploads/image.webp");
    expect(uploadedImageContentType("image.webp")).toBe("image/webp");
    expect(uploadedImageContentType("image.exe")).toBeNull();
  });

  it("checks file signatures against the declared image type", () => {
    const encoder = new TextEncoder();
    expect(hasImageSignature(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg")).toBe(true);
    expect(hasImageSignature(encoder.encode("GIF89a1x1"), "image/gif")).toBe(true);
    expect(hasImageSignature(encoder.encode("RIFF0000WEBPVP8 "), "image/webp")).toBe(true);
    expect(hasImageSignature(encoder.encode("<script>alert(1)</script>"), "image/jpeg")).toBe(false);
  });
});
