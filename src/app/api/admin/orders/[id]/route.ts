import { ApiError, fail, ok, parseJson } from "@/lib/api";
import { adminContext, audit } from "@/lib/admin-api";
import { db } from "@/lib/db";
import { adminOrderUpdateSchema } from "@/lib/validation";
import { assertTransition } from "@/lib/orders";
import { dispatchNotification } from "@/lib/notifications";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    await adminContext();
    const { id } = await params;
    const order = await db.orm.public.Order.whereUnique({ id })
      .include("items")
      .include("statusHistory", (history) =>
        history
          .orderBy((entry) => entry.createdAt.asc())
          .include("changedBy", (user) => user.select("firstName", "lastName")),
      )
      .include("payments")
      .include("user", (user) => user.select("firstName", "lastName", "email", "phone"))
      .include("deliveryZone")
      .first();
    if (!order) throw new ApiError("Order not found.", 404, "NOT_FOUND");
    return ok({ order });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const admin = await adminContext();
    const { id } = await params;
    const input = adminOrderUpdateSchema.parse(await parseJson(request));
    let changedStatus = false;

    const updated = await db.transaction(async (tx) => {
      const order = await tx.orm.public.Order.whereUnique({ id }).first();
      if (!order) throw new ApiError("Order not found.", 404, "NOT_FOUND");

      changedStatus = Boolean(input.status && input.status !== order.orderStatus);
      if (changedStatus && input.status) {
        assertTransition(order.orderStatus, input.status);
        if (input.status === "CANCELLED" && !input.cancelledReason) {
          throw new ApiError("A cancellation reason is required.", 400, "REASON_REQUIRED");
        }
        await tx.orm.public.OrderStatusHistory.create({
          orderId: id,
          previousStatus: order.orderStatus,
          newStatus: input.status,
          changedById: admin.id,
          note: input.note ?? input.cancelledReason ?? null,
        });
      }

      const result = await tx.orm.public.Order.where({ id }).update({
        ...(input.status ? { orderStatus: input.status } : {}),
        ...(input.paymentStatus ? { paymentStatus: input.paymentStatus } : {}),
        ...(input.cancelledReason ? { cancelledReason: input.cancelledReason } : {}),
      });
      if (!result) throw new ApiError("Order not found.", 404, "NOT_FOUND");

      await tx.orm.public.AuditLog.create({
        userId: admin.id,
        action: changedStatus ? "ORDER_STATUS_CHANGED" : "ORDER_UPDATED",
        entityType: "Order",
        entityId: id,
        details: {
          ...(input.status ? { status: input.status } : {}),
          ...(input.paymentStatus ? { paymentStatus: input.paymentStatus } : {}),
          ...(input.note ? { note: input.note } : {}),
        },
      });
      return result;
    });

    if (changedStatus && input.status) {
      await dispatchNotification({
        type: "ORDER_STATUS_CHANGED",
        orderId: updated.id,
        orderNumber: updated.orderNumber,
        status: input.status,
      });
    }

    return ok({ order: updated });
  } catch (error) {
    return fail(error);
  }
}
