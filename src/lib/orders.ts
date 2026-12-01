import { ApiError, ConflictError } from "@/lib/api";
import { STATUS_LABELS } from "@/lib/order-status";
import { db } from "@/lib/db";
import type { OrderStatus } from "@/lib/types";
import { getCartView } from "@/lib/cart";
import { priceCart } from "@/lib/pricing";
import { resolveDelivery } from "@/lib/delivery";
import { getSettings } from "@/lib/settings";
import { dispatchNotification } from "@/lib/notifications";
import type { CheckoutInput } from "@/lib/validation";
import { generateOrderNumber, randomToken } from "@/lib/utils";

export { ORDER_FLOW, STATUS_LABELS } from "@/lib/order-status";

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  ORDER_PLACED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY_FOR_DISPATCH", "CANCELLED"],
  READY_FOR_DISPATCH: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus) {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function assertTransition(from: OrderStatus, to: OrderStatus) {
  if (from === to) return false;
  if (!canTransition(from, to)) {
    throw new ConflictError(`Cannot change an order from ${STATUS_LABELS[from]} to ${STATUS_LABELS[to]}.`);
  }
  return true;
}

/** Creates an order atomically, recalculating prices inside the transaction. */
export async function placeOrder(input: CheckoutInput) {
  const settings = await getSettings();
  if (!settings.storeOpen) {
    throw new ApiError("The store is currently closed for orders.", 503, "STORE_CLOSED");
  }

  const { cart, session } = await getCartView();
  if (!cart || cart.items.length === 0) {
    throw new ApiError("Your cart is empty.", 400, "EMPTY_CART");
  }

  const addressSnapshot = {
    recipientName: input.recipientName,
    recipientPhone: input.recipientPhone,
    region: input.region,
    city: input.city,
    area: input.area,
    street: input.street,
    houseNumber: input.houseNumber,
    landmark: input.landmark || null,
    deliveryInstructions: input.deliveryInstructions || null,
  };

  const delivery = await resolveDelivery({
    address: addressSnapshot,
    requestedZoneId: input.deliveryZoneId,
    subtotal: (await priceCart(cart.items)).subtotal,
    latitude: input.latitude,
    longitude: input.longitude,
    settings,
  });

  const order = await db.transaction(async (tx) => {
    // Re-price inside the transaction so concurrent catalogue changes cannot alter totals.
    const pricing = await priceCart(cart.items, tx.orm);
    if (pricing.hasErrors || pricing.items.length === 0) {
      throw new ApiError("Some items in your cart are no longer available. Please review your cart.", 400, "CART_INVALID");
    }

    const finalDelivery = await resolveDelivery({
      address: addressSnapshot,
      requestedZoneId: input.deliveryZoneId,
      subtotal: pricing.subtotal,
      latitude: input.latitude,
      longitude: input.longitude,
      settings,
    });

    let addressId: string | null = null;
    if (input.saveAddress && session?.sub) {
      const created = await tx.orm.public.Address.create({
        userId: session.sub,
        ...addressSnapshot,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
      });
      addressId = created.id;
    }

    let orderNumber = generateOrderNumber();
    for (let attempt = 0; attempt < 5; attempt++) {
      const existing = await tx.orm.public.Order.where({ orderNumber }).first();
      if (!existing) break;
      orderNumber = generateOrderNumber();
    }

    const totalAmount = pricing.subtotal + finalDelivery.fee;
    const created = await tx.orm.public.Order.include("items").create({
      orderNumber,
      trackingToken: randomToken(24),
      userId: session?.sub ?? null,
      addressId,
      deliveryZoneId: finalDelivery.zoneId,
      customerName: `${input.customerFirstName} ${input.customerLastName}`,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone,
      deliveryAddressSnapshot: {
        ...addressSnapshot,
        deliveryZoneName: finalDelivery.zoneName,
        requiresConfirmation: finalDelivery.requiresConfirmation,
      },
      deliveryZoneNameSnapshot: finalDelivery.zoneName,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      subtotal: pricing.subtotal,
      deliveryFee: finalDelivery.fee,
      totalAmount,
      paymentStatus: "PENDING",
      paymentMethod: null,
      paymentReference: null,
      customerNotes: input.customerNotes || null,
      items: (items) =>
        items.create(
          pricing.items.map((item) => ({
            productId: item.productId,
            productNameSnapshot: item.productName,
            productSlugSnapshot: item.slug,
            productImageSnapshot: item.image,
            unitPriceSnapshot: item.unitPrice,
            quantity: item.quantity,
            selectedVariantSnapshot: item.variantName ? { name: item.variantName } : null,
            selectedAddOnsSnapshot: item.addOnNames,
            lineTotal: item.lineTotal,
          })),
        ),
      statusHistory: (history) =>
        history.create({
          previousStatus: null,
          newStatus: "ORDER_PLACED",
          changedById: session?.sub ?? null,
          note: "Order submitted by customer.",
        }),
      payments: (payments) =>
        payments.create({
          provider: "NONE",
          status: "NOT_APPLICABLE",
          amount: totalAmount,
          currency: settings.currency,
          paymentMethod: null,
          paymentReference: null,
        }),
    });

    await tx.orm.public.CartItem.where({ cartId: cart.id }).deleteAll();
    if (session?.sub) {
      await tx.orm.public.AuditLog.create({
        userId: session.sub,
        action: "ORDER_PLACED",
        entityType: "Order",
        entityId: created.id,
        details: { orderNumber: created.orderNumber },
      });
    }

    return created;
  });

  await dispatchNotification({
    type: "ORDER_PLACED",
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerEmail: input.customerEmail,
  });

  return {
    order,
    requiresConfirmation: delivery.requiresConfirmation,
    deliveryMessage: delivery.message,
  };
}

export async function getOrderForCustomer(orderId: string, userId: string) {
  return db.orm.public.Order.where({ id: orderId, userId })
    .include("items")
    .include("statusHistory", (history) => history.orderBy((entry) => entry.createdAt.asc()))
    .include("deliveryZone")
    .first();
}

export async function getOrderByTrackingToken(token: string) {
  return db.orm.public.Order.where({ trackingToken: token })
    .include("items")
    .include("statusHistory", (history) => history.orderBy((entry) => entry.createdAt.asc()))
    .include("deliveryZone")
    .first();
}
