import { or } from "@prisma/orm-postgres/orm-client";
import { fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { productSchema } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    await adminContext();
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") ?? 20) || 20));
    const search = url.searchParams.get("search")?.trim() ?? "";
    const categoryId = url.searchParams.get("categoryId") ?? undefined;

    let matching = db.orm.public.Product.where({ archivedAt: null });
    if (search) {
      const term = `%${search}%`;
      matching = matching.where((product) => or(product.name.ilike(term), product.slug.ilike(term)));
    }
    if (categoryId) matching = matching.where({ categoryId });

    const [products, total] = await Promise.all([
      matching
        .orderBy((product) => product.createdAt.desc())
        .offset((page - 1) * pageSize)
        .limit(pageSize)
        .include("category", (category) => category.select("name"))
        .include("variants")
        .include("addOnGroups", (links) => links.include("group"))
        .all(),
      matching.aggregate((agg) => ({ total: agg.count() })).then((result) => result.total),
    ]);
    return ok({ products, total, page, pageSize });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await adminContext();
    const input = productSchema.parse(await parseJson(request));
    const product = await db.orm.public.Product.create({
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
      addOnGroups: (links) =>
        links.create(input.addOnGroupIds.map((groupId) => ({ groupId }))),
    });
    await audit({
      userId: admin.id,
      action: "PRODUCT_CREATED",
      entityType: "Product",
      entityId: product.id,
      details: { name: product.name },
    });
    return ok({ product }, 201);
  } catch (error) {
    return fail(error);
  }
}
