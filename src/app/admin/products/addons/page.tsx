import { AddOnManager } from "@/components/admin/addon-manager";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Add-on Groups" };

export default async function AdminAddOnsPage() {
  const settings = await getSettings();
  return <AddOnManager currency={settings.currency} />;
}
