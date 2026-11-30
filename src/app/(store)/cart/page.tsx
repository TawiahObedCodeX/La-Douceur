import { CartView } from "@/components/cart/cart-view";
import { getCartView } from "@/lib/cart";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Your Cart" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const [{ pricing }, settings] = await Promise.all([getCartView(), getSettings()]);
  return (
    <div className="page-container section-spacing">
      <div className="mb-10">
        <p className="eyebrow">Your basket</p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl">Shopping cart</h1>
      </div>
      <CartView pricing={pricing} currency={settings.currency} />
    </div>
  );
}
