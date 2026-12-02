"use client";

import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/client-api";
import { Badge, Card } from "@/components/ui/display";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { formatMoney } from "@/lib/utils";
import { LoadingRegion, Skeleton, Spinner } from "@/components/loading/primitives";
import { LoadError } from "@/components/loading/load-error";

type Zone = {
  id: string;
  name: string;
  description: string | null;
  deliveryFee: number;
  minimumOrderAmount: number;
  freeDeliveryThreshold: number | null;
  estimatedDeliveryMinutes: number | null;
  estimatedDeliveryMaxMinutes: number | null;
  isActive: boolean;
  rules: {
    keywords?: string[];
    maxDistanceKm?: number;
    feePerKm?: number;
    baseDistanceKm?: number;
  } | null;
};

const blank = {
  name: "",
  description: "",
  deliveryFee: "",
  minimumOrderAmount: "",
  freeDeliveryThreshold: "",
  estimatedDeliveryMinutes: "",
  estimatedDeliveryMaxMinutes: "",
  keywords: "",
  maxDistanceKm: "",
  feePerKm: "",
  baseDistanceKm: "",
  isActive: true,
};

export function DeliveryManager({ currency }: { currency: string }) {
  const { notify } = useToast();
  const [zones, setZones] = useState<Zone[]>([]);
  const [form, setForm] = useState({ ...blank });
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ zones: Zone[] }>("/api/admin/delivery-zones");
      setZones(data.zones);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not load delivery zones.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(); }, []);

  function edit(zone: Zone) {
    setEditing(zone.id);
    setForm({
      name: zone.name,
      description: zone.description ?? "",
      deliveryFee: (zone.deliveryFee / 100).toFixed(2),
      minimumOrderAmount: (zone.minimumOrderAmount / 100).toFixed(2),
      freeDeliveryThreshold: zone.freeDeliveryThreshold != null ? (zone.freeDeliveryThreshold / 100).toFixed(2) : "",
      estimatedDeliveryMinutes: zone.estimatedDeliveryMinutes != null ? String(zone.estimatedDeliveryMinutes) : "",
      estimatedDeliveryMaxMinutes: zone.estimatedDeliveryMaxMinutes != null ? String(zone.estimatedDeliveryMaxMinutes) : "",
      keywords: (zone.rules?.keywords ?? []).join(", "),
      maxDistanceKm: zone.rules?.maxDistanceKm != null ? String(zone.rules.maxDistanceKm) : "",
      feePerKm: zone.rules?.feePerKm != null ? (zone.rules.feePerKm / 100).toFixed(2) : "",
      baseDistanceKm: zone.rules?.baseDistanceKm != null ? String(zone.rules.baseDistanceKm) : "",
      isActive: zone.isActive,
    });
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      description: form.description,
      deliveryFee: Math.round(Number(form.deliveryFee) * 100),
      minimumOrderAmount: Math.round(Number(form.minimumOrderAmount || 0) * 100),
      freeDeliveryThreshold: form.freeDeliveryThreshold ? Math.round(Number(form.freeDeliveryThreshold) * 100) : null,
      estimatedDeliveryMinutes: form.estimatedDeliveryMinutes ? Number(form.estimatedDeliveryMinutes) : null,
      estimatedDeliveryMaxMinutes: form.estimatedDeliveryMaxMinutes ? Number(form.estimatedDeliveryMaxMinutes) : null,
      keywords: form.keywords.split(",").map((item) => item.trim()).filter(Boolean),
      maxDistanceKm: form.maxDistanceKm ? Number(form.maxDistanceKm) : null,
      feePerKm: form.feePerKm ? Math.round(Number(form.feePerKm) * 100) : null,
      baseDistanceKm: form.baseDistanceKm ? Number(form.baseDistanceKm) : null,
      isActive: form.isActive,
    };
    try {
      await apiRequest(editing ? `/api/admin/delivery-zones/${editing}` : "/api/admin/delivery-zones", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      notify(editing ? "Delivery zone updated." : "Delivery zone created.");
      setEditing(null);
      setForm({ ...blank });
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save delivery zone.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggle(zone: Zone) {
    setTogglingId(zone.id);
    try {
      await apiRequest(`/api/admin/delivery-zones/${zone.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !zone.isActive }),
      });
      await load();
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not update zone.", "error");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Delivery configuration</p>
        <h1 className="mt-2 font-display text-3xl">Delivery zones</h1>
        <p className="mt-2 text-sm text-ash-500">Charges, minimums and timings are only applied when configured here.</p>
      </div>

      {loading ? (
        <LoadingRegion label="Loading delivery zones">
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div className="card-surface space-y-3 p-6">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-[560px] w-full rounded-card" />
          </div>
          <Skeleton className="mt-6 h-32 w-full rounded-card" />
        </LoadingRegion>
      ) : error ? (
        <LoadError message={error} onRetry={() => void load()} />
      ) : (
        <>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card className="p-6">
          <h2 className="font-display text-xl">Configured zones</h2>
          {zones.length === 0 ? (
            <p className="mt-4 text-sm text-ash-500">No zones configured. Checkout will state that delivery requires confirmation.</p>
          ) : (
            <ul className="mt-5 space-y-4">
              {zones.map((zone) => (
                <li key={zone.id} className="rounded-xl border border-ash-100 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium">{zone.name}</h3>
                        <button
                          type="button"
                          onClick={() => toggle(zone)}
                          disabled={togglingId === zone.id}
                          aria-busy={togglingId === zone.id || undefined}
                          className="inline-flex items-center gap-1.5 disabled:opacity-60"
                        >
                          <Badge tone={zone.isActive ? "success" : "neutral"}>{zone.isActive ? "Active" : "Disabled"}</Badge>
                          {togglingId === zone.id && <Spinner className="text-ash-400" />}
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-ash-500">{zone.description}</p>
                    </div>
                    <button type="button" onClick={() => edit(zone)} className="text-xs font-medium text-ash-700 underline">Edit</button>
                  </div>
                  <div className="mt-3 grid gap-2 text-xs text-ash-500 sm:grid-cols-3">
                    <p>Fee: {formatMoney(zone.deliveryFee, currency)}</p>
                    <p>Minimum: {formatMoney(zone.minimumOrderAmount, currency)}</p>
                    <p>Free over: {zone.freeDeliveryThreshold != null ? formatMoney(zone.freeDeliveryThreshold, currency) : "Not set"}</p>
                    <p>Estimate: {zone.estimatedDeliveryMinutes ?? "—"}{zone.estimatedDeliveryMaxMinutes ? `–${zone.estimatedDeliveryMaxMinutes}` : ""} min</p>
                    <p className="sm:col-span-2">Match words: {(zone.rules?.keywords ?? []).join(", ") || "Name only"}</p>
                    <p>Max distance: {zone.rules?.maxDistanceKm != null ? `${zone.rules.maxDistanceKm} km` : "Not set"}</p>
                    <p>Per km: {zone.rules?.feePerKm != null ? formatMoney(zone.rules.feePerKm, currency) : "Not set"}</p>
                    <p>From km: {zone.rules?.baseDistanceKm ?? 0}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="h-fit p-6">
          <h2 className="font-display text-xl">{editing ? "Edit zone" : "New zone"}</h2>
          <form onSubmit={save} className="mt-5 space-y-4">
            <Field label="Zone name" htmlFor="zone-name" required><Input id="zone-name" value={form.name} required onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></Field>
            <Field label="Description" htmlFor="zone-description"><Textarea id="zone-description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Fee (${currency})`} htmlFor="zone-fee" required><Input id="zone-fee" type="number" min={0} step="0.01" value={form.deliveryFee} required onChange={(e) => setForm((f) => ({ ...f, deliveryFee: e.target.value }))} /></Field>
              <Field label={`Minimum (${currency})`} htmlFor="zone-min"><Input id="zone-min" type="number" min={0} step="0.01" value={form.minimumOrderAmount} onChange={(e) => setForm((f) => ({ ...f, minimumOrderAmount: e.target.value }))} /></Field>
              <Field label={`Free over (${currency})`} htmlFor="zone-free"><Input id="zone-free" type="number" min={0} step="0.01" value={form.freeDeliveryThreshold} onChange={(e) => setForm((f) => ({ ...f, freeDeliveryThreshold: e.target.value }))} /></Field>
              <Field label="Min minutes" htmlFor="zone-time"><Input id="zone-time" type="number" min={0} value={form.estimatedDeliveryMinutes} onChange={(e) => setForm((f) => ({ ...f, estimatedDeliveryMinutes: e.target.value }))} /></Field>
              <Field label="Max minutes" htmlFor="zone-time-max"><Input id="zone-time-max" type="number" min={0} value={form.estimatedDeliveryMaxMinutes} onChange={(e) => setForm((f) => ({ ...f, estimatedDeliveryMaxMinutes: e.target.value }))} /></Field>
            </div>
            <Field label="Address match words" htmlFor="zone-keywords" hint="Comma-separated area, city or region names used to match addresses.">
              <Input id="zone-keywords" value={form.keywords} onChange={(e) => setForm((f) => ({ ...f, keywords: e.target.value }))} />
            </Field>
            <div className="grid grid-cols-2 gap-3 border-t border-ash-100 pt-4">
              <Field label="Max distance (km)" htmlFor="zone-distance" hint="Optional. Leave blank for no distance limit.">
                <Input id="zone-distance" type="number" min={0} step="0.1" value={form.maxDistanceKm} onChange={(e) => setForm((f) => ({ ...f, maxDistanceKm: e.target.value }))} />
              </Field>
              <Field label={`Fee per km (${currency})`} htmlFor="zone-per-km">
                <Input id="zone-per-km" type="number" min={0} step="0.01" value={form.feePerKm} onChange={(e) => setForm((f) => ({ ...f, feePerKm: e.target.value }))} />
              </Field>
              <Field label="Charge from (km)" htmlFor="zone-from-km" hint="Distance included before per-km charges apply.">
                <Input id="zone-from-km" type="number" min={0} step="0.1" value={form.baseDistanceKm} onChange={(e) => setForm((f) => ({ ...f, baseDistanceKm: e.target.value }))} />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-ash-800" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} /> Zone active</label>
            <div className="flex gap-2">
              <Button type="submit" loading={saving}>{editing ? "Save zone" : "Create zone"}</Button>
              {editing && <Button type="button" variant="ghost" disabled={saving} onClick={() => { setEditing(null); setForm({ ...blank }); }}>Cancel</Button>}
            </div>
          </form>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="font-display text-xl">Distance-based rules</h2>
        <p className="mt-3 text-sm leading-6 text-ash-600">
          Distance rules apply only when the business store coordinates are set in Store Settings and a zone defines a
          maximum distance or per-kilometre charge above. Checkout uses the same rules, so the preview matches the
          server-calculated total. No distances or charges are assumed.
        </p>
      </Card>
        </>
      )}
    </div>
  );
}
