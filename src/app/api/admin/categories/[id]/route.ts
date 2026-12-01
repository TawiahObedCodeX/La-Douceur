import { ApiError, fail, NotFoundError, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { categorySchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = categorySchema.partial().parse(await parseJson(request));
    const category = await db.orm.public.Category.where({ id }).update(input);
    if (!category) throw new NotFoundError("Category not found.");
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
    const { total } = await db.orm.public.Product.where({ categoryId: id }).aggregate((agg) => ({
      total: agg.count(),
    }));
    if (total > 0) {
      throw new ApiError("Archive the category instead: it still has products.", 409, "CATEGORY_IN_USE");
    }
    const deleted = await db.orm.public.Category.where({ id }).delete();
    if (!deleted) throw new NotFoundError("Category not found.");
    await audit({ userId: admin.id, action: "CATEGORY_DELETED", entityType: "Category", entityId: id });
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
