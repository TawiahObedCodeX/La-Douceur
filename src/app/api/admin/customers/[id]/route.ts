import { fail, NotFoundError, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { z } from "zod";

type Context = { params: Promise<{ id: string }> };

const schema = z.object({ isActive: z.boolean() });

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = schema.parse(await parseJson(request));
    const user = await db.orm.public.User.where({ id })
      .select("id", "email", "isActive")
      .update({ isActive: input.isActive });
    if (!user) throw new NotFoundError("Customer not found.");
    await audit({
      userId: admin.id,
      action: input.isActive ? "CUSTOMER_ENABLED" : "CUSTOMER_DISABLED",
      entityType: "User",
      entityId: id,
    });
    return ok({ user });
  } catch (error) {
    return fail(error);
  }
}
