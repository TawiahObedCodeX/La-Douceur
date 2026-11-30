import { ProductsManager } from "@/components/admin/products-manager";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Products" };

export default async function AdminProductsPage() {
  const settings = await getSettings();
  return <ProductsManager currency={settings.currency} />;
}
