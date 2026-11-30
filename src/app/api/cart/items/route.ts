import { ApiError, fail, ok, parseJson } from "@/lib/api";
import { ensureGuestCartIdentifier, findOrCreateCart, getCartContext } from "@/lib/cart";
import { priceCart, validateCartSelection } from "@/lib/pricing";
import { cartAddSchema } from "@/lib/validation";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

function sortedIds(value: unknown) {
  return [...new Set(Array.isArray(value) ? value.filter((id) => typeof id === "string") : [])].sort();
}

export async function POST(request: Request) {
  try {
    const input = cartAddSchema.parse(await parseJson(request));
    const selection = await validateCartSelection({
      productId: input.productId,
      variantId: input.variantId ?? null,
      addOnIds: input.addOnIds,
    });
    if (!selection.ok) throw new ApiError(selection.error, 400, "INVALID_SELECTION");

    const { session } = await getCartContext();
    const guestIdentifier = session?.sub ? null : await ensureGuestCartIdentifier();
    const cart = await findOrCreateCart({ userId: session?.sub, sessionIdentifier: guestIdentifier });
    if (!cart) throw new ApiError("Unable to create a cart.", 500, "CART_ERROR");

    const addOnIds = sortedIds(input.addOnIds);
    const items = await db.cartItem.findMany({ where: { cartId: cart.id } });
    const match = items.find(
      (item) =>
        item.productId === input.productId &&
        item.variantId === (input.variantId ?? null) &&
        JSON.stringify(sortedIds(item.selectedAddOns)) === JSON.stringify(addOnIds),
    );

    if (match) {
      await db.cartItem.update({
        where: { id: match.id },
        data: { quantity: { increment: input.quantity } },
      });
    } else {
      await db.cartItem.create({
        data: {
          cartId: cart.id,
          productId: input.productId,
          variantId: input.variantId ?? null,
          selectedAddOns: addOnIds,
          quantity: input.quantity,
        },
      });
    }

    const fresh = await db.cart.findUnique({
      where: { id: cart.id },
      include: { items: { orderBy: { createdAt: "asc" } } },
    });
    const pricing = fresh ? await priceCart(fresh.items) : null;
    const settings = await getSettings();
    return ok({ cartId: cart.id, pricing, currency: settings.currency }, 201);
  } catch (error) {
    return fail(error);
  }
}
