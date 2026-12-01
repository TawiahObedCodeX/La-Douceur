import { fail, NotFoundError, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { addOnGroupSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = addOnGroupSchema.partial().parse(await parseJson(request));
    const group = await db.orm.public.AddOnGroup.where({ id }).update(input);
    if (!group) throw new NotFoundError("Add-on group not found.");
    await audit({ userId: admin.id, action: "ADDON_GROUP_UPDATED", entityType: "AddOnGroup", entityId: id });
    return ok({ group });
  } catch (error) {
    return fail(error);
  }
}
