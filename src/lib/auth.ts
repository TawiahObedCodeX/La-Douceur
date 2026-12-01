import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/lib/db";
import { ForbiddenError, UnauthorizedError } from "@/lib/api";
import {
  SESSION_COOKIE,
  type SessionPayload,
  sessionCookieOptions,
  signSession,
  verifySession,
} from "@/lib/session-token";

export { SESSION_COOKIE, sessionCookieOptions } from "@/lib/session-token";

export const getSession = cache(async (): Promise<SessionPayload | null> => {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
});

export async function requireUser() {
  const session = await getSession();
  if (!session) throw new UnauthorizedError();
  const user = await db.orm.public.User.whereUnique({ id: session.sub })
    .select("id", "firstName", "lastName", "email", "role", "isActive")
    .first();
  if (!user || !user.isActive) throw new UnauthorizedError("Your account is not active.");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new ForbiddenError();
  return user;
}

export async function createSessionCookie(payload: SessionPayload) {
  const token = await signSession(payload);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions);
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Merge a guest cart into the user's cart after sign-in. */
export async function mergeGuestCart(userId: string, sessionIdentifier?: string | null) {
  if (!sessionIdentifier) return;
  const guestCart = await db.orm.public.Cart.where({ sessionIdentifier })
    .include("items")
    .first();
  if (!guestCart || guestCart.items.length === 0) return;

  const userCart = await db.orm.public.Cart.where({ userId }).first();
  if (!userCart) {
    await db.orm.public.Cart.where({ id: guestCart.id }).update({
      userId,
      sessionIdentifier: null,
    });
    return;
  }

  await db.transaction(async (tx) => {
    const userItems = await tx.orm.public.CartItem.where({ cartId: userCart.id }).all();
    for (const item of guestCart.items) {
      const existing = userItems.find(
        (candidate) =>
          candidate.productId === item.productId &&
          candidate.variantId === item.variantId &&
          JSON.stringify(candidate.selectedAddOns) === JSON.stringify(item.selectedAddOns),
      );
      if (existing) {
        await tx.orm.public.CartItem.where({ id: existing.id }).update({
          quantity: existing.quantity + item.quantity,
        });
      } else {
        await tx.orm.public.CartItem.create({
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
          selectedAddOns: item.selectedAddOns,
          quantity: item.quantity,
        });
      }
    }
    await tx.orm.public.Cart.where({ id: guestCart.id }).delete();
  });
}
