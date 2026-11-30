import { describe, expect, it } from "vitest";
import { buildDeliveryRules } from "@/lib/delivery-rules";

describe("buildDeliveryRules", () => {
  it("writes submitted keywords and distance settings", () => {
    expect(buildDeliveryRules({
      keywords: ["central"],
      maxDistanceKm: 8,
      feePerKm: 50,
      baseDistanceKm: 2,
    })).toEqual({
      keywords: ["central"],
      maxDistanceKm: 8,
      feePerKm: 50,
      baseDistanceKm: 2,
    });
  });

  it("preserves existing rules on partial updates and clears nulls", () => {
    expect(buildDeliveryRules(
      { keywords: ["north"] },
      { keywords: ["central"], maxDistanceKm: 8 },
    )).toEqual({ keywords: ["north"], maxDistanceKm: 8 });

    expect(buildDeliveryRules(
      { maxDistanceKm: null },
      { keywords: ["central"], maxDistanceKm: 8 },
    )).toEqual({ keywords: ["central"] });
  });

  it("ignores malformed stored rules", () => {
    expect(buildDeliveryRules({ keywords: ["central"] }, "invalid")).toEqual({ keywords: ["central"] });
  });
});
