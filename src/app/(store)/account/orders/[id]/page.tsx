import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getOrderForCustomer } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { OrderDetailCard } from "@/components/orders/order-detail";

export const dynamic = "force-dynamic";

export default async function AccountOrderPage({ params }: { params: Promise<{ id: string }> }) {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/account/login");
  }
  const { id } = await params;
  const [order, settings] = await Promise.all([getOrderForCustomer(id, user.id), getSettings()]);
  if (!order) notFound();

  return (
    <div className="page-container section-spacing">
      <div className="mb-8">
        <Link href="/account" className="text-sm text-ash-500 hover:text-ash-800">← Back to account</Link>
        <h1 className="mt-4 font-display text-4xl">Order details</h1>
      </div>
      <OrderDetailCard order={order} currency={settings.currency} />
    </div>
  );
}
