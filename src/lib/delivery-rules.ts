import type { DeliveryZoneInput } from "@/lib/validation";

export type DeliveryRules = {
  keywords?: string[];
  maxDistanceKm?: number;
  feePerKm?: number;
  baseDistanceKm?: number;
};

type RuleInput = Partial<
  Pick<DeliveryZoneInput, "keywords" | "maxDistanceKm" | "feePerKm" | "baseDistanceKm">
>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Merge submitted zone rules with existing ones; null clears an optional rule. */
export function buildDeliveryRules(input: RuleInput, existing: unknown = {}): DeliveryRules {
  const rules: Record<string, unknown> = isRecord(existing) ? { ...existing } : {};

  if (input.keywords !== undefined) rules.keywords = input.keywords;

  for (const key of ["maxDistanceKm", "feePerKm", "baseDistanceKm"] as const) {
    const value = input[key];
    if (value === undefined) continue;
    if (value === null) delete rules[key];
    else rules[key] = value;
  }

  return rules as DeliveryRules;
}
