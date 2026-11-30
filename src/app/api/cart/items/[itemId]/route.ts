import { ApiError, fail, ok, parseJson } from "@/lib/api";
import { findOrCreateCart, getCartContext } from "@/lib/cart";
import { priceCart } from "@/lib/pricing";
import { cartUpdateSchema } from "@/lib/validation";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

type Context = { params: Promise<{ itemId: string }> };

async function ownedItem(itemId: string) {
  const { session, guestIdentifier } = await getCartContext();
  const cart = await findOrCreateCart({
    userId: session?.sub,
    sessionIdentifier: session?.sub ? null : guestIdentifier,
  });
  if (!cart) throw new ApiError("Cart not found.", 404, "CART_NOT_FOUND");
  const item = await db.cartItem.findFirst({ where: { id: itemId, cartId: cart.id } });
  if (!item) throw new ApiError("Cart item not found.", 404, "ITEM_NOT_FOUND");
  return { cart, item };
}

async function cartResponse(cartId: string) {
  const fresh = await db.cart.findUnique({
    where: { id: cartId },
    include: { items: { orderBy: { createdAt: "asc" } } },
  });
  const pricing = fresh ? await priceCart(fresh.items) : null;
  const settings = await getSettings();
  return ok({ cartId, pricing, currency: settings.currency });
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const { itemId } = await params;
    const input = cartUpdateSchema.parse(await parseJson(request));
    const { cart, item } = await ownedItem(itemId);
    if (input.quantity === 0) {
      await db.cartItem.delete({ where: { id: item.id } });
    } else {
      await db.cartItem.update({ where: { id: item.id }, data: { quantity: input.quantity } });
    }
    return await cartResponse(cart.id);
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { itemId } = await params;
    const { cart, item } = await ownedItem(itemId);
    await db.cartItem.delete({ where: { id: item.id } });
    return await cartResponse(cart.id);
  } catch (error) {
    return fail(error);
  }
}
