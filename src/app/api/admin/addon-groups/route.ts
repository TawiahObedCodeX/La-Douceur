import { fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { addOnGroupSchema } from "@/lib/validation";

export async function GET() {
  try {
    await adminContext();
    const groups = await db.orm.public.AddOnGroup.orderBy([
      (group) => group.sortOrder.asc(),
      (group) => group.name.asc(),
    ])
      .include("addOns", (addOns) => addOns.orderBy((addOn) => addOn.sortOrder.asc()))
      .include("products", (products) => products.count())
      .all();
    return ok({
      groups: groups.map(({ products, ...group }) => ({
        ...group,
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
    const input = addOnGroupSchema.parse(await parseJson(request));
    const group = await db.orm.public.AddOnGroup.create(input);
    await audit({ userId: admin.id, action: "ADDON_GROUP_CREATED", entityType: "AddOnGroup", entityId: group.id });
    return ok({ group }, 201);
  } catch (error) {
    return fail(error);
  }
}
