import Link from "next/link";
import { Search } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { buttonClasses } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { ErrorState } from "@/components/ui/display";
import { OrderDetailCard } from "@/components/orders/order-detail";
import { cookies } from "next/headers";

export const metadata = { title: "Track Your Order" };
export const dynamic = "force-dynamic";

type Params = Promise<{ token?: string }>;

export default async function TrackPage({ searchParams }: { searchParams: Params }) {
  const { token } = await searchParams;
  const settings = await getSettings();
  const jar = await cookies();
  const saved: string[] = (() => {
    try {
      return JSON.parse(jar.get("ld_tracked_orders")?.value ?? "[]") as string[];
    } catch {
      return [];
    }
  })();

  let order = null;
  if (token) {
    order = await db.orm.public.Order.where({ trackingToken: token })
      .include("items")
      .include("statusHistory", (history) => history.orderBy((entry) => entry.createdAt.asc()))
      .first();
  }

  return (
    <div className="page-container section-spacing">
      <div className="mx-auto max-w-5xl">
        <div className="mb-10">
          <p className="eyebrow">Order tracking</p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl">Track your order</h1>
          <p className="mt-4 max-w-2xl text-ash-500">
            Enter the tracking reference from your confirmation page. This reference is unique to your order —
            order numbers alone cannot be used to view someone else&apos;s details.
          </p>
        </div>

        <form action="/orders/track" method="get" className="card-surface mb-10 flex flex-wrap items-end gap-4 p-6">
          <div className="min-w-[260px] flex-1">
            <Field label="Tracking reference" htmlFor="token">
              <Input id="token" name="token" defaultValue={token ?? ""} placeholder="Paste your tracking reference" />
            </Field>
          </div>
          <button type="submit" className={buttonClasses("primary")}>
            <Search className="h-4 w-4" /> Track Order
          </button>
        </form>

        {saved.length > 0 && !token && (
          <div className="mb-10">
            <h2 className="font-display text-xl">Recently tracked on this device</h2>
            <ul className="mt-4 space-y-2">
              {saved.map((savedToken) => (
                <li key={savedToken}>
                  <Link href={`/orders/track?token=${encodeURIComponent(savedToken)}`} className="text-sm text-ash-600 underline">
                    View order ending in {savedToken.slice(-6)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {token && !order && (
          <ErrorState message="That tracking reference was not recognised. Check the reference from your confirmation page." />
        )}
        {order && <OrderDetailCard order={order} currency={settings.currency} />}
      </div>
    </div>
  );
}
