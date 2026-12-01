import { fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { buildDeliveryRules } from "@/lib/delivery-rules";
import { deliveryZoneSchema } from "@/lib/validation";

export async function GET() {
  try {
    await adminContext();
    const zones = await db.orm.public.DeliveryZone.orderBy((zone) => zone.name.asc()).all();
    return ok({ zones });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const admin = await adminContext();
    const input = deliveryZoneSchema.parse(await parseJson(request));
    const zone = await db.orm.public.DeliveryZone.create({
      name: input.name,
      description: input.description || null,
      deliveryFee: input.deliveryFee,
      minimumOrderAmount: input.minimumOrderAmount,
      freeDeliveryThreshold: input.freeDeliveryThreshold ?? null,
      estimatedDeliveryMinutes: input.estimatedDeliveryMinutes ?? null,
      estimatedDeliveryMaxMinutes: input.estimatedDeliveryMaxMinutes ?? null,
      isActive: input.isActive,
      rules: buildDeliveryRules(input),
    });
    await audit({ userId: admin.id, action: "DELIVERY_ZONE_CREATED", entityType: "DeliveryZone", entityId: zone.id });
    return ok({ zone }, 201);
  } catch (error) {
    return fail(error);
  }
}
