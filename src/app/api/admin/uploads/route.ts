import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ApiError, fail, ok } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { hasImageSignature, MAX_PRODUCT_IMAGE_BYTES, productImageExtension, uploadedImagePath } from "@/lib/uploads";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const admin = await adminContext();
    const form = await request.formData().catch(() => {
      throw new ApiError("Invalid upload request.", 400, "INVALID_UPLOAD");
    });
    const file = form.get("file");

    if (!(file instanceof File)) {
      throw new ApiError("Choose an image to upload.", 400, "IMAGE_REQUIRED");
    }
    const extension = productImageExtension(file.type);
    if (!extension) {
      throw new ApiError("Use a JPG, PNG, WebP or GIF image.", 400, "INVALID_IMAGE_TYPE");
    }
    if (file.size === 0) {
      throw new ApiError("The selected image is empty.", 400, "EMPTY_IMAGE");
    }
    if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
      throw new ApiError("The image must be 5 MB or smaller.", 400, "IMAGE_TOO_LARGE");
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!hasImageSignature(bytes, file.type)) {
      throw new ApiError("The file contents do not match the selected image type.", 400, "INVALID_IMAGE_CONTENT");
    }

    const fileName = `${Date.now()}-${randomUUID()}.${extension}`;
    const directory = path.join(process.cwd(), "storage", "products");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, fileName), Buffer.from(bytes), { flag: "wx" });

    await audit({
      userId: admin.id,
      action: "PRODUCT_IMAGE_UPLOADED",
      entityType: "ProductImage",
      entityId: fileName,
      details: { originalName: file.name.slice(0, 200), size: file.size, contentType: file.type },
    });

    return ok({ path: uploadedImagePath(fileName), fileName }, 201);
  } catch (error) {
    return fail(error);
  }
}
