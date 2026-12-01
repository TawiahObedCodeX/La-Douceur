import type { Order, OrderItem, OrderStatusHistory } from "@/lib/types";
import { Badge, Card, OrderStepper, StatusBadge } from "@/components/ui/display";
import { formatMoney } from "@/lib/utils";
import { STATUS_LABELS, orderStatusTone } from "@/lib/order-status";

type OrderWithDetails = Pick<
  Order,
  | "id"
  | "orderNumber"
  | "createdAt"
  | "orderStatus"
  | "paymentStatus"
  | "subtotal"
  | "deliveryFee"
  | "totalAmount"
  | "deliveryAddressSnapshot"
  | "latitude"
  | "longitude"
  | "cancelledReason"
> & {
  items: Pick<OrderItem, "id" | "quantity" | "productNameSnapshot" | "lineTotal">[];
  statusHistory: Pick<OrderStatusHistory, "id" | "newStatus" | "createdAt" | "note">[];
};

export function OrderDetailCard({ order, currency }: { order: OrderWithDetails; currency: string }) {
  const address = order.deliveryAddressSnapshot as Record<string, string | boolean | null>;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl">{order.orderNumber}</h2>
            <p className="mt-1 text-xs text-ash-400">Placed {new Date(order.createdAt).toLocaleString()}</p>
          </div>
          <StatusBadge status={order.orderStatus} />
        </div>

        <ul className="mt-6 divide-y divide-ash-100 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3">
              <span className="text-ash-700">{item.quantity} × {item.productNameSnapshot}</span>
              <span>{formatMoney(item.lineTotal, currency)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-ash-100 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-ash-500">Subtotal</dt><dd>{formatMoney(order.subtotal, currency)}</dd></div>
          <div className="flex justify-between"><dt className="text-ash-500">Delivery</dt><dd>{formatMoney(order.deliveryFee, currency)}</dd></div>
          <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatMoney(order.totalAmount, currency)}</dd></div>
        </dl>

        <div className="mt-7 border-t border-ash-100 pt-6">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-ash-500">Delivery address</h3>
          <p className="mt-2 text-sm leading-6 text-ash-600">
            {[address.houseNumber, address.street, address.area, address.city, address.region]
              .filter(Boolean)
              .join(", ")}
          </p>
          {order.latitude != null && order.longitude != null && (
            <p className="mt-2 text-xs text-ash-400">Coordinates: {order.latitude}, {order.longitude}</p>
          )}
        </div>
      </Card>

      <div className="space-y-6">
        <Card className="p-6">
          <h3 className="font-display text-lg">Progress</h3>
          <div className="mt-5">
            <OrderStepper status={order.orderStatus} />
          </div>
        </Card>
        <Card className="p-6">
          <h3 className="font-display text-lg">Payment</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone={order.paymentStatus === "PAID" ? "success" : "neutral"}>
              {order.paymentStatus.replaceAll("_", " ")}
            </Badge>
            <Badge tone={orderStatusTone(order.orderStatus)}>{STATUS_LABELS[order.orderStatus]}</Badge>
          </div>
          <p className="mt-3 text-xs leading-5 text-ash-500">
            Payment is arranged with La Douceur after confirmation. No online payment is taken at checkout.
          </p>
        </Card>
        {order.cancelledReason && (
          <Card className="border-red-200 p-6">
            <h3 className="font-display text-lg text-red-800">Cancellation reason</h3>
            <p className="mt-2 text-sm text-red-700">{order.cancelledReason}</p>
          </Card>
        )}
        {order.statusHistory.length > 0 && (
          <Card className="p-6">
            <h3 className="font-display text-lg">Status history</h3>
            <ol className="mt-4 space-y-3 text-xs text-ash-500">
              {[...order.statusHistory].reverse().map((entry) => (
                <li key={entry.id}>
                  <p className="font-medium text-ash-700">{STATUS_LABELS[entry.newStatus]}</p>
                  <p>{new Date(entry.createdAt).toLocaleString()}{entry.note ? ` · ${entry.note}` : ""}</p>
                </li>
              ))}
            </ol>
          </Card>
        )}
      </div>
    </div>
  );
}
