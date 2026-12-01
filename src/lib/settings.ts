import { db } from "@/lib/db";

export const DEFAULT_SETTINGS = {
  id: "store-settings",
  businessName: "La Douceur",
  logo: "/images/ladouceurlogo.jpg" as string | null,
  contactEmail: null as string | null,
  contactPhone: null as string | null,
  address: null as string | null,
  storeLatitude: null as number | null,
  storeLongitude: null as number | null,
  currency: "GHS",
  openingHours: [] as Array<{ day: string; hours: string }>,
  socialLinks: [] as Array<{ label: string; url: string }>,
  aboutText: "",
  deliveryInfo: "",
  deliveryEnabled: true,
  paymentEnabled: false,
  storeOpen: true,
  generalContent: {
    testimonials: [] as Array<{ name: string; quote: string }>,
    addressLabels: {} as Record<string, string>,
  },
  updatedAt: new Date(0),
};

export async function getSettings() {
  const settings = await db.orm.public.StoreSettings.first();
  if (!settings) return DEFAULT_SETTINGS;
  return {
    ...settings,
    openingHours: (settings.openingHours ?? []) as Array<{ day: string; hours: string }>,
    socialLinks: (settings.socialLinks ?? []) as Array<{ label: string; url: string }>,
    generalContent: settings.generalContent as {
      testimonials: Array<{ name: string; quote: string }>;
      addressLabels?: Record<string, string>;
    },
  };
}

export async function getCurrency() {
  return (await getSettings()).currency;
}
