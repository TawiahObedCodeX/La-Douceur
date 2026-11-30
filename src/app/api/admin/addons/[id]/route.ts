import { fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { addOnSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = addOnSchema.partial().parse(await parseJson(request));
    const addOn = await db.addOn.update({ where: { id }, data: input });
    await audit({ userId: admin.id, action: "ADDON_UPDATED", entityType: "AddOn", entityId: id });
    return ok({ addOn });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    await db.addOn.delete({ where: { id } });
    await audit({ userId: admin.id, action: "ADDON_DELETED", entityType: "AddOn", entityId: id });
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
