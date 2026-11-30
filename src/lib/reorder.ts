/**
 * Helpers for turning historical order snapshots into currently valid cart selections.
 * Names are used as a fallback because earlier orders stored only display names.
 */

export type ReorderOption = {
  id: string;
  name: string;
  isAvailable: boolean;
};

export function variantIdFromSnapshot(snapshot: unknown, variants: ReorderOption[]): string | null {
  if (!snapshot || typeof snapshot !== "object") return null;
  const stored = snapshot as { id?: unknown; name?: unknown };
  const byId =
    typeof stored.id === "string"
      ? variants.find((variant) => variant.id === stored.id && variant.isAvailable)
      : undefined;
  const byName =
    typeof stored.name === "string"
      ? variants.find((variant) => variant.name === stored.name && variant.isAvailable)
      : undefined;
  return byId?.id ?? byName?.id ?? null;
}

export function addOnIdsFromSnapshot(
  snapshot: unknown,
  addOns: ReorderOption[],
): { ids: string[]; unresolved: boolean } {
  if (!Array.isArray(snapshot) || snapshot.length === 0) return { ids: [], unresolved: false };

  const ids: string[] = [];
  let unresolved = false;

  for (const entry of snapshot) {
    let match: ReorderOption | undefined;

    if (typeof entry === "string") {
      match =
        addOns.find((addOn) => addOn.id === entry && addOn.isAvailable) ??
        addOns.find((addOn) => addOn.name === entry && addOn.isAvailable);
    } else if (entry && typeof entry === "object") {
      const stored = entry as { id?: unknown; name?: unknown };
      match =
        (typeof stored.id === "string"
          ? addOns.find((addOn) => addOn.id === stored.id && addOn.isAvailable)
          : undefined) ??
        (typeof stored.name === "string"
          ? addOns.find((addOn) => addOn.name === stored.name && addOn.isAvailable)
          : undefined);
    }

    if (!match) {
      unresolved = true;
      continue;
    }
    if (!ids.includes(match.id)) ids.push(match.id);
  }

  return { ids, unresolved };
}
