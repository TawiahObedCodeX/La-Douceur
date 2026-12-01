import { fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { variantSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = variantSchema.parse(await parseJson(request));
    const variant = await db.orm.public.ProductVariant.create({ ...input, productId: id });
    await audit({
      userId: admin.id,
      action: "VARIANT_CREATED",
      entityType: "ProductVariant",
      entityId: variant.id,
      details: { productId: id, name: variant.name },
    });
    return ok({ variant }, 201);
  } catch (error) {
    return fail(error);
  }
}
