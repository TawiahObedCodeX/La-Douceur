import { fail, NotFoundError, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { addOnSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = addOnSchema.partial().parse(await parseJson(request));
    const addOn = await db.orm.public.AddOn.where({ id }).update(input);
    if (!addOn) throw new NotFoundError("Add-on not found.");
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
    const deleted = await db.orm.public.AddOn.where({ id }).delete();
    if (!deleted) throw new NotFoundError("Add-on not found.");
    await audit({ userId: admin.id, action: "ADDON_DELETED", entityType: "AddOn", entityId: id });
    return ok({ deleted: true });
  } catch (error) {
    return fail(error);
  }
}
