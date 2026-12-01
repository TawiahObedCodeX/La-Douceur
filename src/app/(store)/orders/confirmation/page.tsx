import Link from "next/link";
import { CheckCircle2, Clock3 } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/utils";
import { buttonClasses } from "@/components/ui/button";
import { Badge, Card, ErrorState, StatusBadge } from "@/components/ui/display";
import { paymentConfig } from "@/config/payments";

export const metadata = { title: "Order Confirmed" };
export const dynamic = "force-dynamic";

type Params = Promise<{ token?: string; reference?: string }>;

export default async function ConfirmationPage({ searchParams }: { searchParams: Params }) {
  const { token } = await searchParams;
  const settings = await getSettings();
  if (!token) {
    return <div className="page-container section-spacing"><ErrorState message="No order reference was provided." /></div>;
  }
  const order = await db.orm.public.Order.where({ trackingToken: token })
    .include("items")
    .include("statusHistory", (history) => history.orderBy((entry) => entry.createdAt.asc()))
    .first();
  if (!order) {
    return <div className="page-container section-spacing"><ErrorState message="We could not find that order. Check your tracking link and try again." /></div>;
  }

  const address = order.deliveryAddressSnapshot as Record<string, string | boolean | null>;

  return (
    <div className="page-container section-spacing">
      <div className="mx-auto max-w-3xl">
        <div className="rounded-card border border-citrus-200 bg-citrus-100/50 p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-ash-700" strokeWidth={1.5} />
          <p className="eyebrow mt-4">Order request received</p>
          <h1 className="mt-3 font-display text-4xl">Thank you, {order.customerName.split(" ")[0]}</h1>
          <p className="mt-3 text-sm leading-6 text-ash-600">
            Your order number is <strong>{order.orderNumber}</strong>. Keep this page or the link below to track its progress.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Badge tone="warning">Awaiting confirmation</Badge>
            <StatusBadge status={order.orderStatus} />
          </div>
        </div>

        <Card className="mt-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl">Order summary</h2>
              <p className="mt-1 text-xs text-ash-400">Placed {new Date(order.createdAt).toLocaleString()}</p>
            </div>
            <Link
              href={`/orders/track?token=${encodeURIComponent(order.trackingToken)}`}
              className={buttonClasses("outline", "sm")}
            >
              Track this order
            </Link>
          </div>

          <ul className="mt-6 divide-y divide-ash-100 text-sm">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 py-3">
                <div>
                  <p className="font-medium text-ash-800">{item.quantity} × {item.productNameSnapshot}</p>
                  <p className="mt-0.5 text-xs text-ash-400">
                    {[
                      (item.selectedVariantSnapshot as { name?: string } | null)?.name,
                      ...((item.selectedAddOnsSnapshot as string[] | null) ?? []),
                    ].filter(Boolean).join(" · ") || "Standard"}
                  </p>
                </div>
                <span>{formatMoney(item.lineTotal, settings.currency)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-ash-100 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-ash-500">Subtotal</dt><dd>{formatMoney(order.subtotal, settings.currency)}</dd></div>
            <div className="flex justify-between"><dt className="text-ash-500">Delivery</dt><dd>{order.deliveryFee === 0 ? "Confirmed with order" : formatMoney(order.deliveryFee, settings.currency)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatMoney(order.totalAmount, settings.currency)}</dd></div>
          </dl>
        </Card>

        <Card className="mt-6 p-6 sm:p-8">
          <h2 className="font-display text-2xl">Delivery details</h2>
          <p className="mt-4 text-sm leading-7 text-ash-600">
            {[
              address.recipientName,
              [address.houseNumber, address.street, address.area, address.city, address.region].filter(Boolean).join(", "),
              address.landmark ? `Near ${address.landmark}` : null,
              address.deliveryInstructions ? `Instructions: ${address.deliveryInstructions}` : null,
            ].filter(Boolean).join(" · ")}
          </p>
          {order.latitude != null && order.longitude != null && (
            <p className="mt-3 text-xs text-ash-400">Location coordinates were provided: {order.latitude}, {order.longitude}</p>
          )}
          {address.requiresConfirmation && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0" /> {settings.deliveryInfo || "Delivery availability requires confirmation from La Douceur."}
            </p>
          )}
        </Card>

        <p className="mt-6 rounded-xl bg-ash-100 p-5 text-sm leading-6 text-ash-600">{paymentConfig.message}</p>

        <div className="mt-8 text-center">
          <Link href="/menu" className={buttonClasses("primary", "lg")}>Continue browsing</Link>
        </div>
      </div>
    </div>
  );
}
