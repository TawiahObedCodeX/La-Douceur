import bcrypt from "bcryptjs";
import { ApiError, fail, ok, parseJson } from "@/lib/api";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validation";
import { createSessionCookie, mergeGuestCart } from "@/lib/auth";
import { GUEST_CART_COOKIE, getCartContext } from "@/lib/cart";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "login"), 10, 60_000);
    const input = loginSchema.parse(await parseJson(request));
    const user = await db.orm.public.User.where({ email: input.email }).first();
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new ApiError("Incorrect email or password.", 401, "INVALID_CREDENTIALS");
    }
    if (!user.isActive) {
      throw new ApiError("This account is not active. Please contact us.", 403, "ACCOUNT_INACTIVE");
    }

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
