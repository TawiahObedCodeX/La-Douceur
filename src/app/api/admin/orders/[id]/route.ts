import { Prisma } from "@prisma/client";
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
    const order = await db.order.findUnique({
      where: { id },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: "asc" }, include: { changedBy: { select: { firstName: true, lastName: true } } } },
        payments: true,
        user: { select: { firstName: true, lastName: true, email: true, phone: true } },
        deliveryZone: true,
      },
    });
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

    const updated = await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id } });
      if (!order) throw new ApiError("Order not found.", 404, "NOT_FOUND");

      changedStatus = Boolean(input.status && input.status !== order.orderStatus);
      if (changedStatus && input.status) {
        assertTransition(order.orderStatus, input.status);
        if (input.status === "CANCELLED" && !input.cancelledReason) {
          throw new ApiError("A cancellation reason is required.", 400, "REASON_REQUIRED");
        }
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            previousStatus: order.orderStatus,
            newStatus: input.status,
            changedById: admin.id,
            note: input.note ?? input.cancelledReason ?? null,
          },
        });
      }

      const result = await tx.order.update({
        where: { id },
        data: {
          ...(input.status ? { orderStatus: input.status } : {}),
          ...(input.paymentStatus ? { paymentStatus: input.paymentStatus } : {}),
          ...(input.cancelledReason ? { cancelledReason: input.cancelledReason } : {}),
        },
      });

      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action: changedStatus ? "ORDER_STATUS_CHANGED" : "ORDER_UPDATED",
          entityType: "Order",
          entityId: id,
          details: {
            ...(input.status ? { status: input.status } : {}),
            ...(input.paymentStatus ? { paymentStatus: input.paymentStatus } : {}),
            ...(input.note ? { note: input.note } : {}),
          } as Prisma.InputJsonValue,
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
