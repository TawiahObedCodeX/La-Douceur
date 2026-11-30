import type { OrderStatus } from "@prisma/client";

// Client-safe constants shared by server and browser components.
export const ORDER_FLOW: Array<{ status: OrderStatus; label: string; description: string }> = [
  { status: "ORDER_PLACED", label: "Order Placed", description: "We have received your order." },
  { status: "CONFIRMED", label: "Confirmed", description: "We have confirmed your order." },
  { status: "PREPARING", label: "Preparing", description: "Your items are being prepared." },
  { status: "READY_FOR_DISPATCH", label: "Ready", description: "Your order is ready for dispatch." },
  { status: "OUT_FOR_DELIVERY", label: "Out for Delivery", description: "Your order is on its way." },
  { status: "DELIVERED", label: "Delivered", description: "Your order has been delivered." },
];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  ORDER_PLACED: "Order Placed",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY_FOR_DISPATCH: "Ready for Dispatch",
  OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export function orderStatusTone(status: OrderStatus) {
  if (status === "DELIVERED") return "success" as const;
  if (status === "CANCELLED") return "danger" as const;
  if (status === "PREPARING" || status === "READY_FOR_DISPATCH") return "warning" as const;
  return "neutral" as const;
}
