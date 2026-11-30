"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LocateFixed, LockKeyhole, MapPin } from "lucide-react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/display";
import { useToast } from "@/components/ui/toast";
import { formatMoney, cn } from "@/lib/utils";
import { distanceKm } from "@/lib/geo";
import type { PricingResult } from "@/lib/pricing";

type Zone = {
  id: string;
  name: string;
  deliveryFee: number;
  minimumOrderAmount: number;
  freeDeliveryThreshold: number | null;
  estimatedDeliveryMinutes: number | null;
  estimatedDeliveryMaxMinutes: number | null;
  rules: {
    maxDistanceKm?: number;
    feePerKm?: number;
    baseDistanceKm?: number;
  } | null;
};

type Labels = Record<string, string>;

function label(labels: Labels, key: string, fallback: string) {
  return labels[key] || fallback;
}

export function CheckoutForm({
  pricing,
  currency,
  zones,
  storeCoordinates,
  labels,
  paymentMessage,
  user,
}: {
  pricing: PricingResult;
  currency: string;
  zones: Zone[];
  storeCoordinates: { latitude: number; longitude: number } | null;
  labels: Labels;
  paymentMessage: string;
  user: { firstName: string; lastName: string; email: string; phone: string } | null;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [zoneId, setZoneId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const zone = zones.find((item) => item.id === zoneId);
  const distance = useMemo(() => {
    if (!coords || !storeCoordinates) return null;
    return distanceKm(
      coords.latitude,
      coords.longitude,
      storeCoordinates.latitude,
      storeCoordinates.longitude,
    );
  }, [coords, storeCoordinates]);
  const outsideMaxDistance =
    distance != null && zone?.rules?.maxDistanceKm != null && distance > zone.rules.maxDistanceKm;
  const deliveryFee = useMemo(() => {
    if (!zone) return 0;
    if (zone.freeDeliveryThreshold != null && pricing.subtotal >= zone.freeDeliveryThreshold) return 0;
    let fee = zone.deliveryFee;
    if (distance != null && zone.rules?.feePerKm != null && zone.rules.feePerKm > 0) {
      const fromKm = zone.rules.baseDistanceKm ?? 0;
      fee += Math.round(Math.max(0, distance - fromKm) * zone.rules.feePerKm);
    }
    return fee;
  }, [zone, pricing.subtotal, distance]);
  const total = pricing.subtotal + deliveryFee;

  if (pricing.items.length === 0) {
    return (
      <EmptyState
        title="Nothing to check out"
        description="Add items to your cart before starting checkout."
        action={<Link href="/menu" className={buttonClasses("primary")}>Browse the menu</Link>}
      />
    );
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationStatus("Location is not supported by this browser. Please enter your address manually.");
      return;
    }
    setLocating(true);
    setLocationStatus("Requesting your location…");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const point = {
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        };
        setCoords(point);
        setLocationStatus(`Location captured: ${point.latitude}, ${point.longitude}. Confirm or correct your address below.`);
        try {
          const response = await fetch("/api/location/geocode", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(point),
          });
          const payload = await response.json();
          if (response.ok && payload.ok) {
            setLocationStatus(`Location captured: ${payload.data.formattedAddress}. Confirm or correct it below.`);
          }
        } catch {
          // Manual address entry remains available.
        } finally {
          setLocating(false);
        }
      },
      (positionError) => {
        setLocating(false);
        setLocationStatus(
          positionError.code === positionError.PERMISSION_DENIED
            ? "Location access was declined. Please enter your address manually."
            : "We could not determine your location. Please enter your address manually.",
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    const payload = {
      customerFirstName: form.get("customerFirstName"),
      customerLastName: form.get("customerLastName"),
      customerEmail: form.get("customerEmail"),
      customerPhone: form.get("customerPhone"),
      recipientName: form.get("recipientName") || `${form.get("customerFirstName")} ${form.get("customerLastName")}`,
      recipientPhone: form.get("recipientPhone") || form.get("customerPhone"),
      region: form.get("region"),
      city: form.get("city"),
      area: form.get("area"),
      street: form.get("street"),
      houseNumber: form.get("houseNumber"),
      landmark: form.get("landmark") || "",
      deliveryInstructions: form.get("deliveryInstructions") || "",
      customerNotes: form.get("customerNotes") || "",
      deliveryZoneId: zoneId || null,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      saveAddress: form.get("saveAddress") === "on",
    };

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error?.message ?? "Could not place your order.");
      const search = new URLSearchParams({
        token: result.data.trackingToken,
        reference: result.data.orderReference,
      });
      router.push(`/orders/confirmation?${search.toString()}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not place your order.");
      notify("Please review your details and try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <section className="card-surface p-6 sm:p-8">
          <h2 className="font-display text-2xl">Customer information</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="First name" htmlFor="customerFirstName" required>
              <Input id="customerFirstName" name="customerFirstName" defaultValue={user?.firstName} autoComplete="given-name" required />
            </Field>
            <Field label="Last name" htmlFor="customerLastName" required>
              <Input id="customerLastName" name="customerLastName" defaultValue={user?.lastName} autoComplete="family-name" required />
            </Field>
            <Field label="Email address" htmlFor="customerEmail" required>
              <Input id="customerEmail" name="customerEmail" type="email" defaultValue={user?.email} autoComplete="email" required />
            </Field>
            <Field label="Phone number" htmlFor="customerPhone" required>
              <Input id="customerPhone" name="customerPhone" type="tel" defaultValue={user?.phone ?? ""} autoComplete="tel" required />
            </Field>
          </div>
        </section>

        <section className="card-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl">Delivery address</h2>
              <p className="mt-1 text-sm text-ash-500">Manual entry is always available.</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={useCurrentLocation} loading={locating}>
              <LocateFixed className="h-4 w-4" /> Use My Current Location
            </Button>
          </div>
          {locationStatus && (
            <p className={cn("mt-4 rounded-xl px-4 py-3 text-sm", coords ? "bg-citrus-100 text-ash-800" : "bg-ash-50 text-ash-600")} role="status">
              {locationStatus}
            </p>
          )}

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label={label(labels, "region", "Region")} htmlFor="region" required>
              <Input id="region" name="region" required placeholder="Region" />
            </Field>
            <Field label={label(labels, "city", "City / municipality")} htmlFor="city" required>
              <Input id="city" name="city" required placeholder="City or municipality" />
            </Field>
            <Field label={label(labels, "area", "Area / suburb")} htmlFor="area" required>
              <Input id="area" name="area" required placeholder="Area or suburb" />
            </Field>
            <Field label={label(labels, "street", "Street name")} htmlFor="street" required>
              <Input id="street" name="street" required placeholder="Street name" />
            </Field>
            <Field label={label(labels, "houseNumber", "House number / building name")} htmlFor="houseNumber" required>
              <Input id="houseNumber" name="houseNumber" required placeholder="House number or building name" />
            </Field>
            <Field label={label(labels, "landmark", "Landmark (optional)")} htmlFor="landmark">
              <Input id="landmark" name="landmark" placeholder="Nearby landmark" />
            </Field>
            <div className="sm:col-span-2">
              <Field label={label(labels, "deliveryInstructions", "Delivery instructions (optional)")} htmlFor="deliveryInstructions">
                <Textarea id="deliveryInstructions" name="deliveryInstructions" placeholder="Gate code, floor, directions for the rider…" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Delivery zone (optional)" htmlFor="deliveryZoneId" hint="Choose a configured zone, or leave blank for address-based matching.">
                <Select id="deliveryZoneId" name="deliveryZoneId" value={zoneId} onChange={(event) => setZoneId(event.target.value)}>
                  <option value="">Match using my address</option>
                  {zones.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · from {formatMoney(item.deliveryFee, currency)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          </div>
          {!zone && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              Delivery availability and charges require confirmation from La Douceur until a zone is matched.
            </p>
          )}
        </section>

        <section className="card-surface p-6 sm:p-8">
          <h2 className="font-display text-2xl">Additional details</h2>
          <div className="mt-6 space-y-5">
            <Field label="Notes for your order (optional)" htmlFor="customerNotes">
              <Textarea id="customerNotes" name="customerNotes" placeholder="Anything else we should know?" />
            </Field>
            {user && (
              <label className="flex items-center gap-2 text-sm text-ash-600">
                <input type="checkbox" name="saveAddress" className="h-4 w-4 accent-ash-800" />
                Save this address to my account
              </label>
            )}
          </div>
        </section>
      </div>

      <aside className="h-fit space-y-5 lg:sticky lg:top-24">
        <div className="card-surface p-6">
          <h2 className="font-display text-xl">Your order</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {pricing.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span className="text-ash-600">{item.quantity} × {item.productName}</span>
                <span className="shrink-0 font-medium">{formatMoney(item.lineTotal, currency)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-5 space-y-2 border-t border-ash-100 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-ash-500">Subtotal</dt><dd>{formatMoney(pricing.subtotal, currency)}</dd></div>
            <div className="flex justify-between"><dt className="text-ash-500">Delivery</dt><dd>{zone ? formatMoney(deliveryFee, currency) : "Confirmed after order"}</dd></div>
            <div className="flex justify-between text-base font-semibold"><dt>Total</dt><dd>{formatMoney(total, currency)}</dd></div>
          </dl>
          {outsideMaxDistance && (
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800" role="status">
              This address appears outside the selected zone&apos;s configured distance. Delivery will need confirmation.
            </p>
          )}
          {error && <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
          <Button type="submit" size="lg" loading={loading} className="mt-6 w-full">
            Submit Order Request
          </Button>
          <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-ash-500">
            <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {paymentMessage}
          </p>
        </div>
        <Link href="/cart" className="block text-center text-sm text-ash-500 hover:text-ash-800">Back to cart</Link>
      </aside>
    </form>
  );
}
