import Link from "next/link";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { EmptyState } from "@/components/ui/display";
import { buttonClasses } from "@/components/ui/button";
import { getCartView } from "@/lib/cart";
import { getSettings } from "@/lib/settings";
import { db } from "@/lib/db";
import { paymentConfig } from "@/config/payments";
import { getSession } from "@/lib/auth";

export const metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [{ pricing, session }, settings, zones] = await Promise.all([
    getCartView(),
    getSettings(),
    db.orm.public.DeliveryZone.where({ isActive: true })
      .orderBy((zone) => zone.name.asc())
      .all(),
  ]);

  if (!pricing || pricing.items.length === 0) {
    return (
      <div className="page-container section-spacing">
        <div className="mb-10">
          <p className="eyebrow">Almost there</p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl">Checkout</h1>
        </div>
        <EmptyState
          title="Your cart is empty"
          description="Add something delicious to your cart before checking out."
          action={<Link href="/menu" className={buttonClasses("primary")}>Browse the menu</Link>}
        />
      </div>
    );
  }

  const user = session?.sub
    ? await db.orm.public.User.whereUnique({ id: session.sub })
        .select("firstName", "lastName", "email")
        .first()
    : null;

  return (
    <div className="page-container section-spacing">
      <div className="mb-10">
        <p className="eyebrow">Almost there</p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl">Checkout</h1>
        <p className="mt-3 text-sm text-ash-500">Review your details carefully — prices are confirmed on the server when you submit.</p>
      </div>
      <CheckoutForm
        pricing={pricing}
        currency={settings.currency}
        zones={zones.map((zone) => ({
          id: zone.id,
          name: zone.name,
          deliveryFee: zone.deliveryFee,
          minimumOrderAmount: zone.minimumOrderAmount,
          freeDeliveryThreshold: zone.freeDeliveryThreshold,
          estimatedDeliveryMinutes: zone.estimatedDeliveryMinutes,
          estimatedDeliveryMaxMinutes: zone.estimatedDeliveryMaxMinutes,
          rules: zone.rules as {
            maxDistanceKm?: number;
            feePerKm?: number;
            baseDistanceKm?: number;
          } | null,
        }))}
        storeCoordinates={
          settings.storeLatitude != null && settings.storeLongitude != null
            ? { latitude: settings.storeLatitude, longitude: settings.storeLongitude }
            : null
        }
        labels={(settings.generalContent?.addressLabels ?? {}) as Record<string, string>}
        paymentMessage={paymentConfig.message}
        user={user ? { ...user, phone: "" } : null}
      />
    </div>
  );
}
