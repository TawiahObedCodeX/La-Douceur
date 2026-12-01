import { fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { addOnSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = addOnSchema.parse(await parseJson(request));
    const addOn = await db.orm.public.AddOn.create({ ...input, groupId: id });
    await audit({ userId: admin.id, action: "ADDON_CREATED", entityType: "AddOn", entityId: addOn.id });
    return ok({ addOn }, 201);
  } catch (error) {
    return fail(error);
  }
}
