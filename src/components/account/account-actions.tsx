"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function LogoutButton() {
  const router = useRouter();
  const { notify } = useToast();
  const [loading, setLoading] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      loading={loading}
      onClick={async () => {
        setLoading(true);
        try {
          await fetch("/api/auth/logout", { method: "POST" });
          notify("Signed out.");
          router.push("/");
          router.refresh();
        } finally {
          setLoading(false);
        }
      }}
    >
      <LogOut className="h-4 w-4" /> Sign Out
    </Button>
  );
}

export function ReorderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const [loading, setLoading] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      loading={loading}
      onClick={async () => {
        setLoading(true);
        try {
          const response = await fetch("/api/orders/reorder", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId }),
          });
          const payload = await response.json();
          if (!response.ok || !payload.ok) throw new Error(payload.error?.message ?? "Could not reorder.");
          notify(
            payload.data.skipped.length > 0
              ? `${payload.data.added} item(s) added. Some items are no longer available.`
              : `${payload.data.added} item(s) added to your cart.`,
          );
          router.push("/cart");
          router.refresh();
        } catch (error) {
          notify(error instanceof Error ? error.message : "Could not reorder.", "error");
        } finally {
          setLoading(false);
        }
      }}
    >
      <RefreshCw className="h-4 w-4" /> Reorder
    </Button>
  );
}
