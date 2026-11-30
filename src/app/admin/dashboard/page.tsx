import Link from "next/link";
import { AlertTriangle, ArrowUpRight, CircleDollarSign, ClipboardList, CookingPot, PackageX, XCircle } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { cn, formatMoney } from "@/lib/utils";
import { Card, StatusBadge } from "@/components/ui/display";
import { buttonClasses } from "@/components/ui/button";

export const metadata = { title: "Admin Overview" };
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [settings, statusGroups, paidRevenue, recentOrders, popular, unavailable] = await Promise.all([
    getSettings(),
    db.order.groupBy({ by: ["orderStatus"], _count: { _all: true } }),
    db.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { totalAmount: true } }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        orderStatus: true,
        totalAmount: true,
        createdAt: true,
      },
    }),
    db.product.findMany({
      where: { archivedAt: null },
      orderBy: { popularityScore: "desc" },
      take: 5,
      select: { name: true, popularityScore: true },
    }),
    db.product.findMany({
      where: { isAvailable: false, archivedAt: null },
      take: 5,
      select: { id: true, name: true },
    }),
  ]);

  const count = (status: string) => statusGroups.find((group) => group.orderStatus === status)?._count._all ?? 0;
  const totalOrders = statusGroups.reduce((sum, group) => sum + group._count._all, 0);

  const metrics = [
    { label: "Total orders", value: totalOrders, icon: ClipboardList, tone: "text-ash-700" },
    { label: "New orders", value: count("ORDER_PLACED"), icon: ClipboardList, tone: "text-ash-700" },
    { label: "In the kitchen", value: count("CONFIRMED") + count("PREPARING"), icon: CookingPot, tone: "text-amber-700" },
    { label: "Delivered", value: count("DELIVERED"), icon: ArrowUpRight, tone: "text-green-700" },
    { label: "Cancelled", value: count("CANCELLED"), icon: XCircle, tone: "text-red-700" },
    {
      label: "Paid revenue",
      value: formatMoney(paidRevenue._sum.totalAmount ?? 0, settings.currency),
      icon: CircleDollarSign,
      tone: "text-ash-700",
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ash-500">Overview</p>
          <h1 className="mt-1.5 font-display text-xl text-ash-800 sm:text-2xl">Dashboard</h1>
          <p className="mt-1.5 text-sm text-ash-500">A current view of orders and catalogue health.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/orders" className={buttonClasses("primary", "sm")}>
            View orders
          </Link>
          <Link href="/admin/products" className={buttonClasses("outline", "sm")}>
            Manage products
          </Link>
        </div>
      </div>

      <section aria-labelledby="dashboard-metrics-heading">
        <h2 id="dashboard-metrics-heading" className="mb-3 text-sm font-semibold text-ash-800">
          At a glance
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-6 2xl:gap-5">
          {metrics.map((metric) => (
            <Card key={metric.label} className="flex h-full min-h-24 flex-col justify-between p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium leading-4 text-ash-500">{metric.label}</p>
                <metric.icon className={cn("h-4 w-4 shrink-0", metric.tone)} strokeWidth={1.7} />
              </div>
              <p
                className={cn(
                  "mt-3 text-xl font-semibold leading-none text-ash-800 sm:text-2xl",
                  typeof metric.value === "string" && "text-lg sm:text-xl 2xl:text-2xl",
                )}
              >
                {metric.value}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3 2xl:grid-cols-6">
        <Card className="overflow-hidden lg:col-span-2 2xl:col-span-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ash-100 px-4 py-3 sm:px-5 2xl:px-6">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-ash-800 sm:text-lg">Recent orders</h2>
              <p className="mt-0.5 text-xs text-ash-500">The eight newest orders across all statuses.</p>
            </div>
            <Link href="/admin/orders" className="text-xs font-medium text-ash-600 hover:text-ash-800 hover:underline">
              View all
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="px-4 py-8 text-sm text-ash-500 sm:px-5 2xl:px-6">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-ash-100">
              {recentOrders.map((order) => (
                <li key={order.id} className="px-4 py-3 sm:px-5 2xl:px-6">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <div className="min-w-0">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-sm font-semibold text-ash-800 hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="mt-0.5 truncate text-xs text-ash-500">{order.customerName}</p>
                    </div>
                    <StatusBadge status={order.orderStatus} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ash-500">
                    <span>{formatMoney(order.totalAmount, settings.currency)}</span>
                    <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-4 sm:space-y-5 2xl:col-span-2">
          <Card className="p-4 sm:p-5 2xl:p-6">
            <h2 className="text-base font-semibold text-ash-800 sm:text-lg">Popular products</h2>
            <p className="mt-0.5 text-xs text-ash-500">Most popular active items.</p>
            {popular.length === 0 ? (
              <p className="mt-3 text-sm text-ash-500">No active products yet.</p>
            ) : (
              <ol className="mt-3 space-y-2.5">
                {popular.map((product, index) => (
                  <li key={product.name} className="flex items-start justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate text-ash-700">
                      <span className="mr-2 text-xs text-ash-400">{index + 1}.</span>
                      {product.name}
                    </span>
                    <span className="shrink-0 text-xs text-ash-500">{product.popularityScore} pts</span>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Card className="p-4 sm:p-5 2xl:p-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <h2 className="text-base font-semibold text-ash-800 sm:text-lg">Unavailable products</h2>
            </div>
            <p className="mt-0.5 text-xs text-ash-500">Active items customers cannot order.</p>
            {unavailable.length === 0 ? (
              <p className="mt-3 text-sm text-ash-500">Everything is available.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {unavailable.map((product) => (
                  <li key={product.id} className="flex items-start gap-2 text-sm text-ash-700">
                    <PackageX className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span className="min-w-0 truncate">{product.name}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/admin/products" className={buttonClasses("outline", "sm", "mt-4 w-full sm:w-auto")}>
              Manage catalogue
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
