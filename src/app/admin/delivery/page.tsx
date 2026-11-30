import { DeliveryManager } from "@/components/admin/delivery-manager";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Delivery" };

export default async function AdminDeliveryPage() {
  const settings = await getSettings();
  return <DeliveryManager currency={settings.currency} />;
}
