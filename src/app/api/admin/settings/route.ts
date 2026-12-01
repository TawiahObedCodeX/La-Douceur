import { fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { settingsSchema } from "@/lib/validation";

export async function GET() {
  try {
    await adminContext();
    const settings = await getSettings();
    return ok({ settings });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await adminContext();
    const input = settingsSchema.parse(await parseJson(request));
    const current = await db.orm.public.StoreSettings.first();
    const id = current?.id ?? "store-settings";
    const generalContent = {
      ...((current?.generalContent as Record<string, unknown>) ?? {}),
      testimonials: input.testimonials,
      addressLabels: input.addressLabels,
    };

    const fields = {
      businessName: input.businessName,
      logo: input.logo || null,
      contactEmail: input.contactEmail || null,
      contactPhone: input.contactPhone || null,
      address: input.address || null,
      storeLatitude: input.storeLatitude ?? null,
      storeLongitude: input.storeLongitude ?? null,
      currency: input.currency.toUpperCase(),
      deliveryEnabled: input.deliveryEnabled,
      storeOpen: input.storeOpen,
      aboutText: input.aboutText || null,
      deliveryInfo: input.deliveryInfo || null,
      openingHours: input.openingHours,
      socialLinks: input.socialLinks,
      generalContent,
    };

    const settings = await db.orm.public.StoreSettings.upsert({
      create: { id, ...fields },
      update: fields,
      conflictOn: { id },
    });
    await audit({ userId: admin.id, action: "SETTINGS_UPDATED", entityType: "StoreSettings", entityId: id });
    return ok({ settings });
  } catch (error) {
    return fail(error);
  }
}
