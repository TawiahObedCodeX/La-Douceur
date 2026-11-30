import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/utils";
import { settingsSchema } from "@/lib/validation";

describe("Ghana cedi formatting", () => {
  it("formats minor units as Ghana cedis by default", () => {
    expect(formatMoney(850)).toBe("GH₵8.50");
  });

  it("uses GHS as the default settings currency", () => {
    expect(settingsSchema.parse({ businessName: "La Douceur" }).currency).toBe("GHS");
  });
});
