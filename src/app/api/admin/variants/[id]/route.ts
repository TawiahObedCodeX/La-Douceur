import { fail, NotFoundError, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { variantSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = variantSchema.partial().parse(await parseJson(request));
    const variant = await db.orm.public.ProductVariant.where({ id }).update(input);
    if (!variant) throw new NotFoundError("Variant not found.");
    await audit({ userId: admin.id, action: "VARIANT_UPDATED", entityType: "ProductVariant", entityId: id });
    return ok({ variant });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const deleted = await db.orm.public.ProductVariant.where({ id }).delete();
    if (!deleted) throw new NotFoundError("Variant not found.");
    await audit({ userId: admin.id, action: "VARIANT_DELETED", entityType: "ProductVariant", entityId: id });
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
