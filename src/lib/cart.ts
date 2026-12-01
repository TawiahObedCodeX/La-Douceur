import { cookies } from "next/headers";
import { randomToken } from "@/lib/utils";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session-token";
import { priceCart, type PricingResult } from "@/lib/pricing";

export const GUEST_CART_COOKIE = "ld_cart";

export async function ensureGuestCartIdentifier() {
  const store = await cookies();
  let identifier = store.get(GUEST_CART_COOKIE)?.value;
  if (!identifier) {
    identifier = randomToken(18);
    store.set(GUEST_CART_COOKIE, identifier, sessionCookieOptions);
  }
  return identifier;
}

export async function getCartContext() {
  const session = await getSession();
  const store = await cookies();
  const guestIdentifier = store.get(GUEST_CART_COOKIE)?.value ?? null;
  return { session, guestIdentifier };
}

export async function findOrCreateCart(options: {
  userId?: string | null;
  sessionIdentifier?: string | null;
}) {
  if (options.userId) {
    const existing = await db.orm.public.Cart.where({ userId: options.userId }).first();
    if (existing) return existing;
    return db.orm.public.Cart.create({ userId: options.userId });
  }
  if (options.sessionIdentifier) {
    const existing = await db.orm.public.Cart.where({
      sessionIdentifier: options.sessionIdentifier,
    }).first();
    if (existing) return existing;
    return db.orm.public.Cart.create({ sessionIdentifier: options.sessionIdentifier });
  }
  return null;
}

export async function getCartView() {
  const { session, guestIdentifier } = await getCartContext();
  const cart = session?.sub
    ? await db.orm.public.Cart.where({ userId: session.sub })
        .include("items", (items) => items.orderBy((item) => item.createdAt.asc()))
        .first()
    : guestIdentifier
      ? await db.orm.public.Cart.where({ sessionIdentifier: guestIdentifier })
          .include("items", (items) => items.orderBy((item) => item.createdAt.asc()))
          .first()
      : null;

  const pricing: PricingResult = cart
    ? await priceCart(cart.items)
    : { items: [], subtotal: 0, itemCount: 0, issues: [], hasErrors: false };

  return { cart, pricing, session };
}
