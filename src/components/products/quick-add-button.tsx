"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { apiRequest } from "@/lib/client-api";

export function QuickAddButton({
  productId,
  variantId = null,
}: {
  productId: string;
  variantId?: string | null;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [loading, setLoading] = useState(false);

  async function add() {
    setLoading(true);
    try {
      await apiRequest("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, variantId, quantity: 1, addOnIds: [] }),
      });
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
