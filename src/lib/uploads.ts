export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;

const productImageExtensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const uploadedImageContentTypes: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export function productImageExtension(contentType: string): string | null {
  return productImageExtensions[contentType.toLowerCase()] ?? null;
}

export function uploadedImageContentType(fileName: string): string | null {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  return uploadedImageContentTypes[extension] ?? null;
}

export function hasImageSignature(bytes: Uint8Array, contentType: string): boolean {
  const matches = (offset: number, text: string) =>
    text.split("").every((character, index) => bytes[offset + index] === character.charCodeAt(0));
  const startsWithBytes = (signature: number[]) =>
    signature.every((byte, index) => bytes[index] === byte);

  switch (contentType.toLowerCase()) {
    case "image/jpeg":
      return startsWithBytes([0xff, 0xd8, 0xff]);
    case "image/png":
      return startsWithBytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "image/gif":
      return matches(0, "GIF87a") || matches(0, "GIF89a");
    case "image/webp":
      return matches(0, "RIFF") && matches(8, "WEBP");
    default:
      return false;
  }
}

export function isSafeUploadedImageName(fileName: string): boolean {
  return /^[A-Za-z0-9_-]+\.(jpg|png|webp|gif)$/.test(fileName);
}

export function uploadedImagePath(fileName: string): string {
  return `/api/uploads/${fileName}`;
}
