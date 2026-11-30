"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { DataTable, EmptyState, StatusBadge } from "@/components/ui/display";
import { Input, Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/order-status";

type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  orderStatus: keyof typeof STATUS_LABELS;
  paymentStatus: string;
  totalAmount: number;
  createdAt: string;
  _count?: { items: number };
};

export function OrdersManager({ currency }: { currency: string }) {
  const { notify } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  async function load() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ pageSize: "100" });
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const data = await apiRequest<{ orders: Order[] }>(`/api/admin/orders?${params.toString()}`);
      setOrders(data.orders);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not load orders.", "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [search, status, from, to]);

  return (
    <div>
      <div className="mb-6">
        <p className="eyebrow">Operations</p>
        <h1 className="mt-2 font-display text-3xl">Orders</h1>
      </div>

      <div className="card-surface mb-5 flex flex-wrap gap-3 p-4">
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order number, email or phone" className="w-64" />
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-48">
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" aria-label="From date" />
        <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" aria-label="To date" />
        <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setStatus(""); setFrom(""); setTo(""); }}>Clear</Button>
      </div>

      {loading ? (
        <p className="text-sm text-ash-500">Loading…</p>
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" description="Try adjusting your filters." />
      ) : (
        <div className="card-surface overflow-hidden">
          <DataTable headers={["Order", "Customer", "Status", "Payment", "Total", "Placed", ""]}>
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="px-4 py-3 font-medium"><Link href={`/admin/orders/${order.id}`} className="hover:underline">{order.orderNumber}</Link></td>
                <td className="px-4 py-3">
                  <p className="text-ash-700">{order.customerName}</p>
                  <p className="text-xs text-ash-400">{order.customerEmail}</p>
                </td>
                <td className="px-4 py-3"><StatusBadge status={order.orderStatus} /></td>
                <td className="px-4 py-3 text-xs text-ash-500">{order.paymentStatus.replaceAll("_", " ")}</td>
                <td className="px-4 py-3">{formatMoney(order.totalAmount, currency)}</td>
                <td className="px-4 py-3 text-xs text-ash-400">{new Date(order.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3"><Link href={`/admin/orders/${order.id}`} className="text-xs font-medium text-ash-700 underline">Open</Link></td>
              </tr>
            ))}
          </DataTable>
        </div>
      )}
    </div>
  );
}
