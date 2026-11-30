import { ApiError, fail, ok, parseJson } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { addOnIdsFromSnapshot, variantIdFromSnapshot } from "@/lib/reorder";
import { z } from "zod";

const schema = z.object({ orderId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const { orderId } = schema.parse(await parseJson(request));
    const order = await db.order.findFirst({
      where: { id: orderId, userId: user.id },
      include: { items: true },
    });
    if (!order) throw new ApiError("Order not found.", 404, "NOT_FOUND");

    const cart = (await db.cart.findUnique({ where: { userId: user.id } })) ?? (await db.cart.create({ data: { userId: user.id } }));
    let added = 0;
    const skipped: string[] = [];

    await db.$transaction(async (tx) => {
      for (const item of order.items) {
        if (!item.productId) {
          skipped.push(item.productNameSnapshot);
          continue;
        }
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          include: {
            variants: true,
            addOnGroups: { include: { group: { include: { addOns: true } } } },
          },
        });
        if (!product || !product.isAvailable || product.archivedAt) {
          skipped.push(item.productNameSnapshot);
          continue;
        }

        const hasVariantSelection = item.selectedVariantSnapshot != null;
        const variantId = variantIdFromSnapshot(item.selectedVariantSnapshot, product.variants);
        if (hasVariantSelection && !variantId) {
          skipped.push(item.productNameSnapshot);
          continue;
        }

        const availableAddOns = product.addOnGroups
          .filter((link) => link.group.isAvailable)
          .flatMap((link) => link.group.addOns.filter((addOn) => addOn.isAvailable));
        const addOns = addOnIdsFromSnapshot(item.selectedAddOnsSnapshot, availableAddOns);
        if (addOns.unresolved) {
          skipped.push(item.productNameSnapshot);
          continue;
        }

        await tx.cartItem.create({
          data: {
            cartId: cart.id,
            productId: product.id,
            variantId,
            quantity: item.quantity,
            selectedAddOns: addOns.ids,
          },
        });
        added += 1;
      }
    });

    if (added === 0) {
      throw new ApiError("None of these items are available to reorder right now.", 400, "NOTHING_AVAILABLE");
    }
    return ok({ added, skipped });
  } catch (error) {
    return fail(error);
  }
}
