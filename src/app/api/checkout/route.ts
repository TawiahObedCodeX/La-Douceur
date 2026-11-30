import { cookies } from "next/headers";
import { fail, ok, parseJson } from "@/lib/api";
import { checkoutSchema } from "@/lib/validation";
import { placeOrder } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "checkout"), 6, 60_000);
    const input = checkoutSchema.parse(await parseJson(request));
    const result = await placeOrder(input);
    const settings = await getSettings();
    const response = ok(
      {
        orderReference: result.order.orderNumber,
        trackingToken: result.order.trackingToken,
        totalAmount: result.order.totalAmount,
        currency: settings.currency,
        requiresConfirmation: result.requiresConfirmation,
        deliveryMessage: result.deliveryMessage,
      },
      201,
    );

    // Capability-style tracking tokens let guests revisit their orders without a guessable ID.
    const jar = await cookies();
    const existing = jar.get("ld_tracked_orders")?.value;
    let tokens: string[] = [];
    if (existing) {
      try {
        const parsed: unknown = JSON.parse(existing);
        if (Array.isArray(parsed)) {
          tokens = parsed.filter((token): token is string => typeof token === "string");
        }
      } catch {
        // A malformed cookie must never invalidate an already-created order.
      }
    }
    const updated = [...new Set([...tokens, result.order.trackingToken])].slice(-10);
    jar.set("ld_tracked_orders", JSON.stringify(updated), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch (error) {
    return fail(error);
  }
}
