import "dotenv/config";
import { afterEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { distanceKm, resolveDelivery } from "@/lib/delivery";
import { DEFAULT_SETTINGS } from "@/lib/settings";

afterEach(() => {
  vi.restoreAllMocks();
});

const address = { region: "Central", city: "Springfield", area: "Downtown" };

function settings(overrides: Partial<typeof DEFAULT_SETTINGS> = {}) {
  return { ...DEFAULT_SETTINGS, deliveryEnabled: true, ...overrides };
}

function mockZones(zones: unknown[]) {
  vi.spyOn(db.orm.public.DeliveryZone, "where").mockReturnValue({
    all: async () => zones,
  } as never);
}

function zone(overrides: Record<string, unknown> = {}) {
  return {
    id: "z1",
    name: "Springfield Central",
    description: "Central district",
    deliveryFee: 500,
    minimumOrderAmount: 1000,
    freeDeliveryThreshold: 2000,
    estimatedDeliveryMinutes: 20,
    estimatedDeliveryMaxMinutes: 35,
    isActive: true,
    rules: { keywords: ["springfield"] },
    ...overrides,
  };
}

describe("distanceKm", () => {
  it("returns zero for identical points and about 111 km per latitude degree", () => {
    expect(distanceKm(9.1, 38.7, 9.1, 38.7)).toBe(0);
    expect(distanceKm(0, 0, 1, 0)).toBeCloseTo(111.19, 1);
  });
});

describe("resolveDelivery", () => {
  it("never invents a fee when no active zone matches", async () => {
    mockZones([]);
    const result = await resolveDelivery({ address, subtotal: 3000, settings: settings() });

    expect(result).toMatchObject({
      zoneId: null,
      fee: 0,
      requiresConfirmation: true,
    });
    expect(result.message).toContain("require confirmation");
  });

  it("matches configured keywords and applies the configured fee and ETA", async () => {
    mockZones([zone()]);
    const result = await resolveDelivery({ address, subtotal: 1500, settings: settings() });

    expect(result).toMatchObject({
      zoneId: "z1",
      zoneName: "Springfield Central",
      fee: 500,
      requiresConfirmation: false,
      estimatedDeliveryMinutes: 20,
      estimatedDeliveryMaxMinutes: 35,
    });
  });

  it("waives the fee only at the configured free-delivery threshold", async () => {
    mockZones([zone()]);
    const below = await resolveDelivery({ address, subtotal: 1999, settings: settings() });
    const atThreshold = await resolveDelivery({ address, subtotal: 2000, settings: settings() });

    expect(below.fee).toBe(500);
    expect(atThreshold.fee).toBe(0);
  });

  it("enforces configured minimums and rejects unknown requested zones", async () => {
    mockZones([zone()]);
    await expect(resolveDelivery({ address, subtotal: 500, settings: settings() }))
      .rejects.toMatchObject({ code: "MINIMUM_ORDER" });
    await expect(resolveDelivery({
      address,
      subtotal: 3000,
      requestedZoneId: "missing-zone",
      settings: settings(),
    })).rejects.toMatchObject({ code: "INVALID_ZONE" });
  });

  it("rejects when delivery is disabled", async () => {
    await expect(resolveDelivery({
      address,
      subtotal: 3000,
      settings: settings({ deliveryEnabled: false }),
    })).rejects.toMatchObject({ code: "DELIVERY_DISABLED", status: 403 });
  });

  it("enforces configured distance limits when coordinates are available", async () => {
    mockZones([zone({ minimumOrderAmount: 0, rules: { keywords: ["springfield"], maxDistanceKm: 5 } })]);
    await expect(resolveDelivery({
      address,
      subtotal: 3000,
      latitude: 0,
      longitude: 0,
      settings: settings({ storeLatitude: 10, storeLongitude: 10 }),
    })).rejects.toMatchObject({ code: "OUT_OF_RANGE" });
  });
});
