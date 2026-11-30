"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { withNext } from "@/lib/redirects";

export function QuickAddButton({
  productId,
  requiresOptions,
  slug,
  signedIn = false,
}: {
  productId: string;
  requiresOptions: boolean;
  slug: string;
  signedIn?: boolean;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [loading, setLoading] = useState(false);
  const productHref = `/products/${slug}`;

  if (requiresOptions) {
    return (
      <Link
        href={signedIn ? productHref : withNext("/account/login", productHref)}
        className={buttonClasses("primary", "sm")}
      >
        Choose options
      </Link>
    );
  }

  async function add() {
    setLoading(true);
    try {
      const response = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity: 1, addOnIds: [] }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) throw new Error(payload.error?.message ?? "Could not add item.");
      notify("Added to your cart.");
      router.refresh();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not add item.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button size="sm" onClick={add} loading={loading} aria-label="Add to cart">
      <Plus className="h-4 w-4" /> Add
    </Button>
  );
}
