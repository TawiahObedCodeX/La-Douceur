import { describe, expect, it } from "vitest";
import { addOnIdsFromSnapshot, variantIdFromSnapshot } from "@/lib/reorder";

const options = [
  { id: "v1", name: "Large", isAvailable: true },
  { id: "v2", name: "Small", isAvailable: false },
];

const addOns = [
  { id: "a1", name: "Extra fruit", isAvailable: true },
  { id: "a2", name: "Removed extra", isAvailable: false },
];

describe("variantIdFromSnapshot", () => {
  it("resolves stored names and ids to currently available variants", () => {
    expect(variantIdFromSnapshot({ name: "Large" }, options)).toBe("v1");
    expect(variantIdFromSnapshot({ id: "v1", name: "Large" }, options)).toBe("v1");
    expect(variantIdFromSnapshot({ name: "Small" }, options)).toBeNull();
    expect(variantIdFromSnapshot(null, options)).toBeNull();
  });
});

describe("addOnIdsFromSnapshot", () => {
  it("maps historical names to current add-on ids", () => {
    expect(addOnIdsFromSnapshot(["Extra fruit"], addOns)).toEqual({ ids: ["a1"], unresolved: false });
    expect(addOnIdsFromSnapshot([{ id: "a1", name: "Extra fruit" }], addOns)).toEqual({
      ids: ["a1"],
      unresolved: false,
    });
  });

  it("deduplicates ids and reports unavailable or unknown extras", () => {
    expect(addOnIdsFromSnapshot(["Extra fruit", "Extra fruit"], addOns)).toEqual({
      ids: ["a1"],
      unresolved: false,
    });
    expect(addOnIdsFromSnapshot(["Removed extra"], addOns).unresolved).toBe(true);
    expect(addOnIdsFromSnapshot(["Unknown"], addOns).unresolved).toBe(true);
    expect(addOnIdsFromSnapshot(null, addOns)).toEqual({ ids: [], unresolved: false });
  });
});
