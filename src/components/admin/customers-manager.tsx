"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/client-api";
import { Badge, DataTable, EmptyState } from "@/components/ui/display";
import { useToast } from "@/components/ui/toast";
import { LoadingRegion, Spinner } from "@/components/loading/primitives";
import { TableSkeleton } from "@/components/loading/page-skeletons";
import { LoadError } from "@/components/loading/load-error";

type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  _count: { orders: number };
};

export function CustomersManager() {
  const { notify } = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ customers: Customer[] }>("/api/admin/customers");
      setCustomers(data.customers);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not load customers.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(); }, []);

  async function toggle(customer: Customer) {
    setPendingId(customer.id);
    try {
      await apiRequest(`/api/admin/customers/${customer.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !customer.isActive }),
      });
      notify(customer.isActive ? "Customer disabled." : "Customer enabled.");
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not update customer.", "error");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <p className="eyebrow">People</p>
        <h1 className="mt-2 font-display text-3xl">Customers</h1>
      </div>
      {loading ? (
        <LoadingRegion label="Loading customers">
          <TableSkeleton rows={8} columns={6} />
        </LoadingRegion>
      ) : error ? (
        <LoadError message={error} onRetry={() => void load()} />
      ) : customers.length === 0 ? (
        <EmptyState title="No customers" description="Registered customers will appear here." />
      ) : (
        <div className="card-surface overflow-hidden">
          <DataTable headers={["Name", "Contact", "Orders", "Status", "Joined", ""]}>
            {customers.map((customer) => (
              <tr key={customer.id}>
                <td className="px-4 py-3 font-medium">{customer.firstName} {customer.lastName}</td>
                <td className="px-4 py-3 text-ash-500">{customer.email}<br /><span className="text-xs text-ash-400">{customer.phone ?? "—"}</span></td>
                <td className="px-4 py-3">{customer._count.orders}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggle(customer)}
                    disabled={pendingId === customer.id}
                    aria-busy={pendingId === customer.id || undefined}
                    className="inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    <Badge tone={customer.isActive ? "success" : "danger"}>{customer.isActive ? "Active" : "Disabled"}</Badge>
                    {pendingId === customer.id && <Spinner className="text-ash-400" />}
                  </button>
                </td>
                <td className="px-4 py-3 text-xs text-ash-400">{new Date(customer.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3 text-xs"><Link href={`/admin/orders?search=${encodeURIComponent(customer.email)}`} className="underline">Orders</Link></td>
              </tr>
            ))}
          </DataTable>
        </div>
      )}
    </div>
  );
}
