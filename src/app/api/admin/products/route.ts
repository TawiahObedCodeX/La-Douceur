import { Prisma } from "@prisma/client";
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

    const where: Prisma.ProductWhereInput = {
      archivedAt: null,
      ...(search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { slug: { contains: search, mode: "insensitive" } }] } : {}),
      ...(categoryId ? { categoryId } : {}),
    };
    const [products, total] = await Promise.all([
      db.product.findMany({
        where,
        include: { category: { select: { name: true } }, variants: true, addOnGroups: { include: { group: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.product.count({ where }),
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
    const product = await db.product.create({
      data: {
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
        addOnGroups: {
          create: input.addOnGroupIds.map((groupId) => ({ groupId })),
        },
      },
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
