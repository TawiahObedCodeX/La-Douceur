import { ApiError, fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { categorySchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = categorySchema.partial().parse(await parseJson(request));
    const category = await db.category.update({ where: { id }, data: input });
    await audit({
      userId: admin.id,
      action: "CATEGORY_UPDATED",
      entityType: "Category",
      entityId: id,
      details: input,
    });
    return ok({ category });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const count = await db.product.count({ where: { categoryId: id } });
    if (count > 0) {
      throw new ApiError("Archive the category instead: it still has products.", 409, "CATEGORY_IN_USE");
    }
    await db.category.delete({ where: { id } });
    await audit({ userId: admin.id, action: "CATEGORY_DELETED", entityType: "Category", entityId: id });
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
