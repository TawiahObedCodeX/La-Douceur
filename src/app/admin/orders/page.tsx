import { OrdersManager } from "@/components/admin/orders-manager";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  const settings = await getSettings();
  return <OrdersManager currency={settings.currency} />;
}
