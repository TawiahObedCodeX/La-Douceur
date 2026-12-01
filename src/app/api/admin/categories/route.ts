import { fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { categorySchema } from "@/lib/validation";

export async function GET() {
  try {
    await adminContext();
    const categories = await db.orm.public.Category.orderBy([
      (category) => category.sortOrder.asc(),
      (category) => category.name.asc(),
    ])
      .include("products", (products) => products.count())
      .all();
    return ok({
      categories: categories.map(({ products, ...category }) => ({
        ...category,
        _count: { products },
      })),
    });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await adminContext();
    const input = categorySchema.parse(await parseJson(request));
    const category = await db.orm.public.Category.create(input);
    await audit({
      userId: admin.id,
      action: "CATEGORY_CREATED",
      entityType: "Category",
      entityId: category.id,
      details: { name: category.name },
    });
    return ok({ category }, 201);
  } catch (error) {
    return fail(error);
  }
}
