import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/utils";
import { Badge, Card, EmptyState, StatusBadge } from "@/components/ui/display";
import { LogoutButton, ReorderButton } from "@/components/account/account-actions";

export const metadata = { title: "My Account" };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/account/login");
  }
  const [orders, settings] = await Promise.all([
    db.orm.public.Order.where({ userId: user.id })
      .orderBy((order) => order.createdAt.desc())
      .include("items")
      .limit(50)
      .all(),
    getSettings(),
  ]);

  return (
    <div className="page-container section-spacing">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">My account</p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl">Hello, {user.firstName}</h1>
          <p className="mt-3 text-sm text-ash-500">{user.email}</p>
        </div>
        <LogoutButton />
      </div>

      <h2 className="mb-5 font-display text-2xl">Order history</h2>
      {orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Your previous orders will appear here once you place one."
          action={<Link href="/menu" className="text-sm font-medium text-ash-700 underline">Explore the menu</Link>}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg">{order.orderNumber}</h3>
                    <StatusBadge status={order.orderStatus} />
                    <Badge tone={order.paymentStatus === "PAID" ? "success" : "neutral"}>{order.paymentStatus.replaceAll("_", " ")}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ash-400">{new Date(order.createdAt).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatMoney(order.totalAmount, settings.currency)}</p>
                  <p className="text-xs text-ash-400">{order.items.length} item(s)</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href={`/account/orders/${order.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-ash-700 underline">
                  View details <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <ReorderButton orderId={order.id} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
