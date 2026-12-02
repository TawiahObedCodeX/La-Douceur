"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Card, OrderStepper, StatusBadge, Badge, ErrorState } from "@/components/ui/display";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/utils";
import { ORDER_FLOW, STATUS_LABELS } from "@/lib/order-status";
import { AdminOrderDetailSkeleton } from "@/components/loading/page-skeletons";
import { LoadError } from "@/components/loading/load-error";

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddressSnapshot: Record<string, string>;
  orderStatus: keyof typeof STATUS_LABELS;
  paymentStatus: "PENDING" | "PAID" | "FAILED" | "REFUNDED" | "NOT_REQUIRED";
  paymentMethod: string | null;
  paymentReference: string | null;
  customerNotes: string | null;
  cancelledReason: string | null;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  items: Array<{
    id: string;
    productNameSnapshot: string;
    unitPriceSnapshot: number;
    quantity: number;
    lineTotal: number;
    selectedVariantSnapshot: { name?: string } | null;
    selectedAddOnsSnapshot: string[] | null;
  }>;
  statusHistory: Array<{ id: string; newStatus: keyof typeof STATUS_LABELS; note: string | null; createdAt: string; changedBy: { firstName: string; lastName: string } | null }>;
  payments: Array<{ id: string; provider: string; status: string; amount: number }>;
  deliveryZone: { name: string } | null;
  user: { firstName: string; lastName: string; email: string } | null;
};

const flowStatuses = ORDER_FLOW.map((step) => step.status);

export function OrderDetailManager({ id, currency }: { id: string; currency: string }) {
  const { notify } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [note, setNote] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ order: Order }>(`/api/admin/orders/${id}`);
      setOrder(data.order);
      setStatus("");
      setPaymentStatus("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load order.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(); }, [id]);

  async function save() {
    if (!order) return;
    if (!status && !paymentStatus && !note) return;
    setSaving(true);
    try {
      await apiRequest(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          ...(status ? { status } : {}),
          ...(paymentStatus ? { paymentStatus } : {}),
          ...(note ? { note } : {}),
        }),
      });
      notify("Order updated.");
      setNote("");
      await load();
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : "Could not update order.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function cancel() {
    if (!order) return;
    setCancelling(true);
    try {
      await apiRequest(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "CANCELLED", cancelledReason: reason }),
      });
      setCancelOpen(false);
      notify("Order cancelled.");
      await load();
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : "Could not cancel order.", "error");
    } finally {
      setCancelling(false);
    }
  }

  if (loading && !order) return <AdminOrderDetailSkeleton />;
  if (error && !order) return <LoadError message={error} onRetry={() => void load()} />;
  if (error) return <ErrorState message={error} />;
  if (!order) return null;

  const address = order.deliveryAddressSnapshot ?? {};
  const allowedStatuses = flowStatuses.filter((candidate) => {
    const index = flowStatuses.indexOf(order.orderStatus);
    return index >= 0 && flowStatuses.indexOf(candidate) > index;
  });

  return (
    <div>
      <div className="mb-6">
        <Link href="/admin/orders" className="text-sm text-ash-500 hover:text-ash-800">← All orders</Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl">{order.orderNumber}</h1>
          <StatusBadge status={order.orderStatus} />
        </div>
        <p className="mt-1 text-xs text-ash-400">Placed {new Date(order.createdAt).toLocaleString()}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="font-display text-xl">Items</h2>
            <ul className="mt-4 divide-y divide-ash-100 text-sm">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-3">
                  <div>
                    <p className="font-medium">{item.quantity} × {item.productNameSnapshot}</p>
                    <p className="text-xs text-ash-400">
                      {[item.selectedVariantSnapshot?.name, ...(item.selectedAddOnsSnapshot ?? [])].filter(Boolean).join(" · ") || "Standard"}
                    </p>
                  </div>
                  <span>{formatMoney(item.lineTotal, currency)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-ash-100 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-ash-500">Subtotal</dt><dd>{formatMoney(order.subtotal, currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-ash-500">Delivery</dt><dd>{formatMoney(order.deliveryFee, currency)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatMoney(order.totalAmount, currency)}</dd></div>
            </dl>
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-xl">Customer & delivery</h2>
            <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div><p className="text-xs uppercase tracking-wider text-ash-400">Customer</p><p className="mt-1">{order.customerName}</p><p className="text-ash-500">{order.customerEmail}</p><p className="text-ash-500">{order.customerPhone}</p></div>
              <div><p className="text-xs uppercase tracking-wider text-ash-400">Address</p><p className="mt-1">{[address.houseNumber, address.street, address.area, address.city, address.region].filter(Boolean).join(", ")}</p>
                {address.deliveryInstructions && <p className="mt-1 text-ash-500">{address.deliveryInstructions}</p>}
              </div>
              <div><p className="text-xs uppercase tracking-wider text-ash-400">Zone</p><p className="mt-1">{order.deliveryZone?.name ?? "Delivery requires confirmation"}</p></div>
              <div><p className="text-xs uppercase tracking-wider text-ash-400">Coordinates</p><p className="mt-1">{order.latitude != null && order.longitude != null ? `${order.latitude}, ${order.longitude}` : "Not provided"}</p></div>
            </div>
            {order.customerNotes && <p className="mt-5 rounded-xl bg-ash-50 p-4 text-sm text-ash-600">Customer note: {order.customerNotes}</p>}
          </Card>

          <Card className="p-6">
            <h2 className="font-display text-xl">Status history</h2>
            <ol className="mt-4 space-y-3 text-sm">
              {order.statusHistory.map((entry) => (
                <li key={entry.id} className="flex justify-between gap-3 border-b border-ash-100 pb-2 last:border-0">
                  <span>{STATUS_LABELS[entry.newStatus]}{entry.note ? ` — ${entry.note}` : ""}</span>
                  <span className="text-xs text-ash-400">{new Date(entry.createdAt).toLocaleString()}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="font-display text-lg">Update order</h2>
            <div className="mt-5 space-y-4">
              <Field label="Order status" htmlFor="order-status">
                <Select id="order-status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="">No change</option>
                  {allowedStatuses.map((candidate) => <option key={candidate} value={candidate}>{STATUS_LABELS[candidate]}</option>)}
                </Select>
              </Field>
              <Field label="Payment status" htmlFor="payment-status" hint="Change only after confirming payment outside the platform.">
                <Select id="payment-status" value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                  <option value="">No change</option>
                  {["PENDING", "PAID", "FAILED", "REFUNDED", "NOT_REQUIRED"].map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}
                </Select>
              </Field>
              <Field label="Internal note" htmlFor="order-note">
                <Textarea id="order-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Only visible to administrators" />
              </Field>
              <Button onClick={save} loading={saving} className="w-full" disabled={!status && !paymentStatus && !note}>Save changes</Button>
              <Button variant="danger" className="w-full" onClick={() => setCancelOpen(true)} disabled={order.orderStatus === "CANCELLED" || order.orderStatus === "DELIVERED"}>Cancel order</Button>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-display text-lg">Progress</h3>
            <div className="mt-5"><OrderStepper status={order.orderStatus} /></div>
          </Card>

          <Card className="p-6">
            <h3 className="font-display text-lg">Payment record</h3>
            <div className="mt-3 space-y-2">
              {order.payments.map((payment) => (
                <div key={payment.id} className="flex justify-between text-xs text-ash-500">
                  <span>{payment.provider} · {payment.status}</span>
                  <span>{formatMoney(payment.amount, currency)}</span>
                </div>
              ))}
              {order.paymentReference && <p className="text-xs text-ash-400">Reference: {order.paymentReference}</p>}
              <Badge tone={order.paymentStatus === "PAID" ? "success" : "warning"}>{order.paymentStatus.replaceAll("_", " ")}</Badge>
            </div>
          </Card>
        </div>
      </div>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this order">
        <Field label="Cancellation reason" htmlFor="cancel-reason" required>
          <Input id="cancel-reason" value={reason} onChange={(e) => setReason(e.target.value)} required />
        </Field>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setCancelOpen(false)} disabled={cancelling}>Keep order</Button>
          <Button variant="danger" onClick={cancel} loading={cancelling} disabled={!reason.trim()}>Cancel order</Button>
        </div>
      </Modal>
    </div>
  );
}
