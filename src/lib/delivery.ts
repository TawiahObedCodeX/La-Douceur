import { ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { distanceKm } from "@/lib/geo";
import type { getSettings } from "@/lib/settings";

export { distanceKm } from "@/lib/geo";

type Settings = Awaited<ReturnType<typeof getSettings>>;

type ZoneRules = {
  keywords?: string[];
  maxDistanceKm?: number;
  feePerKm?: number;
  baseDistanceKm?: number;
};

export type DeliveryAddressParts = {
  region: string;
  city: string;
  area: string;
};

export type DeliveryResolution = {
  zoneId: string | null;
  zoneName: string | null;
  fee: number;
  requiresConfirmation: boolean;
  estimatedDeliveryMinutes: number | null;
  estimatedDeliveryMaxMinutes: number | null;
  message: string | null;
};

function zoneKeywords(zone: { name: string; description: string | null; rules: unknown }) {
  const rules = (zone.rules ?? {}) as ZoneRules;
  return [
    ...(Array.isArray(rules.keywords) ? rules.keywords : []),
    zone.name,
    ...(zone.description ? zone.description.split(/[,;|/]/).map((part) => part.trim()) : []),
  ]
    .filter((keyword) => keyword.length > 1)
    .map((keyword) => keyword.toLowerCase());
}

/** Resolve an address to an admin-configured delivery zone. Never invents a fee. */
export async function resolveDelivery(options: {
  address: DeliveryAddressParts;
  requestedZoneId?: string | null;
  subtotal: number;
  latitude?: number | null;
  longitude?: number | null;
  settings: Settings;
}): Promise<DeliveryResolution> {
  const { address, requestedZoneId, subtotal, latitude, longitude, settings } = options;

  if (!settings.deliveryEnabled) {
    throw new ApiError("Delivery is currently unavailable. Please contact us.", 403, "DELIVERY_DISABLED");
  }

  const zones = await db.orm.public.DeliveryZone.where({ isActive: true }).all();
  let zone =
    requestedZoneId !== undefined && requestedZoneId !== null
      ? zones.find((candidate) => candidate.id === requestedZoneId)
      : undefined;

  if (!requestedZoneId && !zone) {
    const haystack = `${address.region} ${address.city} ${address.area}`.toLowerCase();
    zone = zones
      .filter((candidate) => zoneKeywords(candidate).some((keyword) => haystack.includes(keyword)))
      .sort((a, b) => zoneKeywords(b)[0]?.length - zoneKeywords(a)[0]?.length)[0];
  }

  if (requestedZoneId && !zone) {
    throw new ApiError("The selected delivery zone is not available.", 400, "INVALID_ZONE");
  }

  if (!zone) {
    return {
      zoneId: null,
      zoneName: null,
      fee: 0,
      requiresConfirmation: true,
      estimatedDeliveryMinutes: null,
      estimatedDeliveryMaxMinutes: null,
      message:
        "No configured delivery zone matches this address yet. Delivery availability and charges require confirmation from La Douceur.",
    };
  }

  if (zone.minimumOrderAmount > 0 && subtotal < zone.minimumOrderAmount) {
    throw new ApiError(
      `This delivery zone has a minimum order. Please add more items to continue.`,
      400,
      "MINIMUM_ORDER",
    );
  }

  const rules = (zone.rules ?? {}) as ZoneRules;
  let fee = zone.deliveryFee;

  if (
    latitude != null &&
    longitude != null &&
    settings.storeLatitude != null &&
    settings.storeLongitude != null
  ) {
    const distance = distanceKm(
      latitude,
      longitude,
      settings.storeLatitude,
      settings.storeLongitude,
    );
    if (rules.maxDistanceKm != null && distance > rules.maxDistanceKm) {
      throw new ApiError("This address is outside our configured delivery distance.", 400, "OUT_OF_RANGE");
    }
    if (rules.feePerKm != null && rules.feePerKm > 0) {
      const fromKm = rules.baseDistanceKm ?? 0;
      fee += Math.round(Math.max(0, distance - fromKm) * rules.feePerKm);
    }
  }

  if (zone.freeDeliveryThreshold != null && subtotal >= zone.freeDeliveryThreshold) {
    fee = 0;
  }

  return {
    zoneId: zone.id,
    zoneName: zone.name,
    fee,
    requiresConfirmation: false,
    estimatedDeliveryMinutes: zone.estimatedDeliveryMinutes,
    estimatedDeliveryMaxMinutes: zone.estimatedDeliveryMaxMinutes,
    message: null,
  };
}
