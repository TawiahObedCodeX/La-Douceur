import { Prisma } from "@prisma/client";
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
    const current = await db.storeSettings.findFirst();
    const id = current?.id ?? "store-settings";
    const generalContent = {
      ...((current?.generalContent as Record<string, unknown>) ?? {}),
      testimonials: input.testimonials,
      addressLabels: input.addressLabels,
    } as Prisma.InputJsonValue;

    const settings = await db.storeSettings.upsert({
      where: { id },
      create: {
        id,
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
        openingHours: input.openingHours as Prisma.InputJsonValue,
        socialLinks: input.socialLinks as Prisma.InputJsonValue,
        generalContent,
      },
      update: {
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
        openingHours: input.openingHours as Prisma.InputJsonValue,
        socialLinks: input.socialLinks as Prisma.InputJsonValue,
        generalContent,
      },
    });
    await audit({ userId: admin.id, action: "SETTINGS_UPDATED", entityType: "StoreSettings", entityId: id });
    return ok({ settings });
  } catch (error) {
    return fail(error);
  }
}
