"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/utils";

export type VariantOption = { id: string; name: string; additionalPrice: number; isAvailable: boolean };
export type AddOnOption = { id: string; name: string; additionalPrice: number; groupName: string };

export function AddToCartForm({
  productId,
  basePrice,
  currency,
  variants,
  addOns,
}: {
  productId: string;
  basePrice: number;
  currency: string;
  variants: VariantOption[];
  addOns: AddOnOption[];
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [variantId, setVariantId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);

  const unitPrice = useMemo(() => {
    const variant = variants.find((item) => item.id === variantId);
    const extras = addOns.filter((item) => selected.includes(item.id)).reduce((sum, item) => sum + item.additionalPrice, 0);
    return basePrice + (variant?.additionalPrice ?? 0) + extras;
  }, [basePrice, variants, variantId, addOns, selected]);

  async function submit() {
    setLoading(true);
    try {
      const response = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, variantId, addOnIds: selected, quantity }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) throw new Error(payload.error?.message ?? "Could not add item.");
      notify("Added to your cart.");
      router.push("/cart");
      router.refresh();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not add item.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {variants.length > 0 && (
        <fieldset>
          <legend className="label-base">Choose an option</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => (
              <label
                key={variant.id}
                className={`cursor-pointer rounded-pill border px-4 py-2 text-sm transition-colors ${
                  variantId === variant.id
                    ? "border-ash-800 bg-ash-800 text-white"
                    : "border-ash-200 bg-white text-ash-700 hover:border-ash-400"
                } ${!variant.isAvailable ? "pointer-events-none opacity-40" : ""}`}
              >
                <input
                  type="radio"
                  name="variant"
                  className="sr-only"
                  checked={variantId === variant.id}
                  disabled={!variant.isAvailable}
                  onChange={() => setVariantId(variant.id)}
                />
                {variant.name}
                {variant.additionalPrice > 0 && (
                  <span className="ml-2 text-xs opacity-70">+{formatMoney(variant.additionalPrice, currency)}</span>
                )}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {addOns.length > 0 && (
        <fieldset>
          <legend className="label-base">Add extras</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {addOns.map((addOn) => (
              <label key={addOn.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-ash-100 bg-white px-4 py-3 text-sm hover:border-ash-300">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-ash-800"
                  checked={selected.includes(addOn.id)}
                  onChange={() =>
                    setSelected((current) =>
                      current.includes(addOn.id) ? current.filter((id) => id !== addOn.id) : [...current, addOn.id],
                    )
                  }
                />
                <span className="flex-1 text-ash-700">{addOn.name}</span>
                <span className="text-xs text-ash-500">+{formatMoney(addOn.additionalPrice, currency)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center rounded-pill border border-ash-200 bg-white">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ash-600 hover:bg-ash-100 disabled:opacity-40"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            disabled={quantity <= 1}
            aria-label="Decrease quantity"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{quantity}</span>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ash-600 hover:bg-ash-100 disabled:opacity-40"
            onClick={() => setQuantity((value) => Math.min(50, value + 1))}
            disabled={quantity >= 50}
            aria-label="Increase quantity"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <Button size="lg" onClick={submit} loading={loading} className="flex-1 sm:flex-none">
          Add to Cart · {formatMoney(unitPrice * quantity, currency)}
        </Button>
      </div>
      <p className="text-xs text-ash-400">
        Final prices are confirmed on the server before your order is placed.
      </p>
    </div>
  );
}
