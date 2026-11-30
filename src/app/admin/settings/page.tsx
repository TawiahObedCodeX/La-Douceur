import { SettingsManager } from "@/components/admin/settings-manager";
import { paymentConfig } from "@/config/payments";

export const metadata = { title: "Store Settings" };

export default function AdminSettingsPage() {
  return <SettingsManager paymentEnabledByEnvironment={paymentConfig.enabled} />;
}
