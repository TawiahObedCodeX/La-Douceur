import bcrypt from "bcryptjs";
import { ApiError, fail, ok, parseJson } from "@/lib/api";
import { db } from "@/lib/db";
import { registerSchema } from "@/lib/validation";
import { createSessionCookie, mergeGuestCart } from "@/lib/auth";
import { GUEST_CART_COOKIE, getCartContext } from "@/lib/cart";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "register"), 5, 60_000);
    const input = registerSchema.parse(await parseJson(request));
    const existing = await db.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ApiError("An account with this email already exists.", 409, "EMAIL_TAKEN");
    }

    const user = await db.user.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone || null,
        passwordHash: await bcrypt.hash(input.password, 12),
        role: "CUSTOMER",
      },
    });

    const { guestIdentifier } = await getCartContext();
    await mergeGuestCart(user.id, guestIdentifier);
    await createSessionCookie({
      sub: user.id,
      email: user.email,
      role: user.role,
      firstName: user.firstName,
    });

    const response = ok({
      user: { id: user.id, email: user.email, firstName: user.firstName, role: user.role },
    });
    response.cookies.delete(GUEST_CART_COOKIE);
    return response;
  } catch (error) {
    return fail(error);
  }
}
