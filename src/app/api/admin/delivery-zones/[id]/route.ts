import { fail, NotFoundError, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { buildDeliveryRules } from "@/lib/delivery-rules";
import { deliveryZoneSchema } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = deliveryZoneSchema.partial().parse(await parseJson(request));
    const existing = await db.orm.public.DeliveryZone.whereUnique({ id }).first();
    if (!existing) throw new NotFoundError("Delivery zone not found.");

    const hasRuleUpdate =
      input.keywords !== undefined ||
      input.maxDistanceKm !== undefined ||
      input.feePerKm !== undefined ||
      input.baseDistanceKm !== undefined;
    const rules = buildDeliveryRules(input, existing.rules);

    const updated = await db.orm.public.DeliveryZone.where({ id }).update({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description || null } : {}),
      ...(input.deliveryFee !== undefined ? { deliveryFee: input.deliveryFee } : {}),
      ...(input.minimumOrderAmount !== undefined ? { minimumOrderAmount: input.minimumOrderAmount } : {}),
      ...(input.freeDeliveryThreshold !== undefined ? { freeDeliveryThreshold: input.freeDeliveryThreshold } : {}),
      ...(input.estimatedDeliveryMinutes !== undefined ? { estimatedDeliveryMinutes: input.estimatedDeliveryMinutes } : {}),
      ...(input.estimatedDeliveryMaxMinutes !== undefined ? { estimatedDeliveryMaxMinutes: input.estimatedDeliveryMaxMinutes } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(hasRuleUpdate ? { rules } : {}),
    });
    if (!updated) throw new NotFoundError("Delivery zone not found.");
    await audit({ userId: admin.id, action: "DELIVERY_ZONE_UPDATED", entityType: "DeliveryZone", entityId: id });
    return ok({ zone: updated });
  } catch (error) {
    return fail(error);
  }
}
