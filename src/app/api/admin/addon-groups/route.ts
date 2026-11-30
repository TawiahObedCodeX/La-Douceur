import { fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { addOnGroupSchema } from "@/lib/validation";

export async function GET() {
  try {
    await adminContext();
    const groups = await db.addOnGroup.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { addOns: { orderBy: { sortOrder: "asc" } }, _count: { select: { products: true } } },
    });
    return ok({ groups });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await adminContext();
    const input = addOnGroupSchema.parse(await parseJson(request));
    const group = await db.addOnGroup.create({ data: input });
    await audit({ userId: admin.id, action: "ADDON_GROUP_CREATED", entityType: "AddOnGroup", entityId: group.id });
    return ok({ group }, 201);
  } catch (error) {
    return fail(error);
  }
}
