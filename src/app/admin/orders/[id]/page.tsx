import { OrderDetailManager } from "@/components/admin/order-detail-manager";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Order Details" };

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, settings] = await Promise.all([params, getSettings()]);
  return <OrderDetailManager id={id} currency={settings.currency} />;
}
