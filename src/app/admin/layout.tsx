import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { AdminShell } from "@/components/layout/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    redirect("/account/login");
  }
  const settings = await getSettings();
  return (
    <AdminShell adminName={`${admin.firstName} ${admin.lastName}`} businessName={settings.businessName} logo={settings.logo}>
      {children}
    </AdminShell>
  );
}
