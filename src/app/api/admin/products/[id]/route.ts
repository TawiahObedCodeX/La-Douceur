import { ApiError, fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { productSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = productSchema.parse(await parseJson(request));
    const product = await db.transaction(async (tx) => {
      const updated = await tx.orm.public.Product.where({ id }).update({
        categoryId: input.categoryId,
        name: input.name,
        slug: input.slug,
        description: input.description,
        basePrice: input.basePrice,
        salePrice: input.salePrice ?? null,
        image: input.image || null,
        isFeatured: input.isFeatured,
        isAvailable: input.isAvailable,
        ingredients: input.ingredients || null,
        allergenInformation: input.allergenInformation || null,
        dietaryInformation: input.dietaryInformation || null,
        preparationTime: input.preparationTime ?? null,
        preparationInfo: input.preparationInfo || null,
      });
      await tx.orm.public.ProductAddOnGroup.where({ productId: id }).deleteAll();
      if (input.addOnGroupIds.length > 0) {
        await tx.orm.public.ProductAddOnGroup.createAll(
          input.addOnGroupIds.map((groupId) => ({ productId: id, groupId })),
        );
      }
      return updated;
    });
    if (!product) throw new ApiError("Product not found.", 404, "NOT_FOUND");
    await audit({
      userId: admin.id,
      action: "PRODUCT_UPDATED",
      entityType: "Product",
      entityId: id,
      details: { name: product.name },
    });
    return ok({ product });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    // Archive rather than hard-delete so historical order items remain intact.
    await db.orm.public.Product.where({ id }).update({
      archivedAt: new Date(),
      isAvailable: false,
    });
    await audit({ userId: admin.id, action: "PRODUCT_ARCHIVED", entityType: "Product", entityId: id });
    return ok({ archived: true });
  } catch (error) {
    return fail(error);
  }
}
