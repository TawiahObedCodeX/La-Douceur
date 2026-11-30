import { cookies } from "next/headers";
import { cache } from "react";
import { Prisma } from "@prisma/client";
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
  const user = await db.user.findUnique({
    where: { id: session.sub },
    select: { id: true, firstName: true, lastName: true, email: true, role: true, isActive: true },
  });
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
  const guestCart = await db.cart.findUnique({
    where: { sessionIdentifier },
    include: { items: true },
  });
  if (!guestCart || guestCart.items.length === 0) return;

  const userCart = await db.cart.findUnique({ where: { userId } });
  if (!userCart) {
    await db.cart.update({
      where: { id: guestCart.id },
      data: { userId, sessionIdentifier: null },
    });
    return;
  }

  await db.$transaction(async (tx) => {
    const userItems = await tx.cartItem.findMany({ where: { cartId: userCart.id } });
    for (const item of guestCart.items) {
      const existing = userItems.find(
        (candidate) =>
          candidate.productId === item.productId &&
          candidate.variantId === item.variantId &&
          JSON.stringify(candidate.selectedAddOns) === JSON.stringify(item.selectedAddOns),
      );
      if (existing) {
        await tx.cartItem.update({
          where: { id: existing.id },
          data: { quantity: { increment: item.quantity } },
        });
      } else {
        await tx.cartItem.create({
          data: {
            cartId: userCart.id,
            productId: item.productId,
            variantId: item.variantId,
            selectedAddOns: item.selectedAddOns as Prisma.InputJsonValue,
            quantity: item.quantity,
          },
        });
      }
    }
    await tx.cart.delete({ where: { id: guestCart.id } });
  });
}
