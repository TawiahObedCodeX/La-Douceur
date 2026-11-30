import { fail, ok } from "@/lib/api";
import { getCartView } from "@/lib/cart";
import { getSettings } from "@/lib/settings";

export async function GET() {
  try {
    const { cart, pricing } = await getCartView();
    const settings = await getSettings();
    return ok({ cartId: cart?.id ?? null, ...pricing, currency: settings.currency });
  } catch (error) {
    return fail(error);
  }
}
