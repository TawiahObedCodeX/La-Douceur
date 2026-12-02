"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/display";
import { useToast } from "@/components/ui/toast";
import { apiRequest } from "@/lib/client-api";
import { formatMoney } from "@/lib/utils";
import { LoadingImage } from "@/components/loading/loading-image";
import { Spinner } from "@/components/loading/primitives";
import type { PricingResult } from "@/lib/pricing";

export function CartView({ pricing, currency }: { pricing: PricingResult; currency: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [items, setItems] = useState(pricing.items);

  async function mutate(itemId: string, body: { quantity?: number }, remove = false) {
    setBusyId(itemId);
    try {
      const data = await apiRequest<{ pricing: PricingResult }>(`/api/cart/items/${itemId}`, {
        method: remove ? "DELETE" : "PATCH",
        body: remove ? undefined : JSON.stringify(body),
      });
      setItems(data.pricing.items);
      notify(remove ? "Item removed from cart." : "Cart updated.");
      router.refresh();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Cart update failed.", "error");
    } finally {
      setBusyId(null);
    }
  }

  const subtotal = items.filter((item) => item.available).reduce((sum, item) => sum + item.lineTotal, 0);

  if (items.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty"
        description="Explore the menu and add something delicious to get started."
        action={<Link href="/menu" className={buttonClasses("primary")}>Browse the menu</Link>}
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="card-surface flex gap-4 p-4 sm:p-5"
            aria-busy={busyId === item.id || undefined}
          >
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-ash-100 sm:h-28 sm:w-28">
              {item.image && <LoadingImage src={item.image} alt={item.productName} fill sizes="112px" className="object-cover" />}
            </div>
            <div className="flex flex-1 flex-wrap items-start justify-between gap-3">
              <div>
                <Link href={`/products/${item.slug}`} className="font-display text-lg text-ash-800 hover:text-ash-500">
                  {item.productName}
                </Link>
                <p className="mt-1 text-xs text-ash-500">
                  {[item.variantName, ...item.addOnNames].filter(Boolean).join(" · ") || "Standard"}
                </p>
                {item.issue && <p className="mt-2 text-xs text-red-600">{item.issue}</p>}
                <p className="mt-3 text-sm font-semibold text-ash-800">{formatMoney(item.unitPrice, currency)} each</p>
              </div>
              <div className="flex flex-col items-end gap-3">
                <p className="font-semibold text-ash-800">{formatMoney(item.lineTotal, currency)}</p>
                <div className="flex items-center gap-2">
                  <div className="flex items-center rounded-full border border-ash-200">
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-ash-600 hover:bg-ash-100 disabled:opacity-40"
                      onClick={() => mutate(item.id, { quantity: item.quantity - 1 })}
                      disabled={busyId === item.id || item.quantity <= 1}
                      aria-label={`Decrease ${item.productName} quantity`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center text-sm">{item.quantity}</span>
                    {busyId === item.id && <Spinner className="mx-1 text-ash-400" />}
                    <button
                      type="button"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-ash-600 hover:bg-ash-100 disabled:opacity-40"
                      onClick={() => mutate(item.id, { quantity: item.quantity + 1 })}
                      disabled={busyId === item.id || item.quantity >= 50}
                      aria-label={`Increase ${item.productName} quantity`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="rounded-full p-2 text-ash-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                    onClick={() => mutate(item.id, {}, true)}
                    disabled={busyId === item.id}
                    aria-label={`Remove ${item.productName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
        {pricing.issues.length > 0 && !pricing.hasErrors && (
          <p className="text-xs text-ash-500">{pricing.issues[0]}</p>
        )}
      </div>

      <aside className="h-fit rounded-card border border-ash-100 bg-white p-6 shadow-soft lg:sticky lg:top-24">
        <h2 className="font-display text-xl">Order summary</h2>
        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between"><dt className="text-ash-500">Subtotal</dt><dd>{formatMoney(subtotal, currency)}</dd></div>
          <div className="flex justify-between"><dt className="text-ash-500">Delivery</dt><dd className="text-ash-500">Calculated at checkout</dd></div>
          <div className="border-t border-ash-100 pt-4 text-base font-semibold">
            <div className="flex justify-between"><dt>Total</dt><dd>{formatMoney(subtotal, currency)}</dd></div>
          </div>
        </dl>
        <Button
          className="mt-6 w-full"
          size="lg"
          disabled={pricing.hasErrors || subtotal === 0}
          onClick={() => {
            if (pricing.hasErrors) {
              notify("Please review unavailable items in your cart.", "error");
              return;
            }
            router.push("/checkout");
          }}
        >
          Proceed to Checkout
        </Button>
        <Link href="/menu" className="mt-4 block text-center text-sm text-ash-500 hover:text-ash-800">Continue shopping</Link>
      </aside>
    </div>
  );
}
