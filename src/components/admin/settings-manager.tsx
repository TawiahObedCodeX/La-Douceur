"use client";

import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/client-api";
import { Badge, Card } from "@/components/ui/display";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/toast";
import { safeImageSrc } from "@/lib/images";
import { AdminFormPageSkeleton } from "@/components/loading/page-skeletons";
import { LoadError } from "@/components/loading/load-error";

type Settings = {
  businessName: string;
  logo: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  address: string | null;
  storeLatitude: number | null;
  storeLongitude: number | null;
  currency: string;
  deliveryEnabled: boolean;
  paymentEnabled: boolean;
  storeOpen: boolean;
  aboutText: string | null;
  deliveryInfo: string | null;
  openingHours: Array<{ day: string; hours: string }>;
  socialLinks: Array<{ label: string; url: string }>;
  generalContent: { testimonials?: Array<{ name: string; quote: string }>; addressLabels?: Record<string, string> };
};

const addressLabelFields = [
  { key: "region", label: "Region", fallback: "Region" },
  { key: "city", label: "City / municipality", fallback: "City / municipality" },
  { key: "area", label: "Area / suburb", fallback: "Area / suburb" },
  { key: "street", label: "Street name", fallback: "Street name" },
  { key: "houseNumber", label: "House number / building name", fallback: "House number / building name" },
  { key: "landmark", label: "Landmark", fallback: "Landmark (optional)" },
  { key: "deliveryInstructions", label: "Delivery instructions", fallback: "Delivery instructions (optional)" },
] as const;

export function SettingsManager({ paymentEnabledByEnvironment }: { paymentEnabledByEnvironment: boolean }) {
  const { notify } = useToast();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ settings: Settings }>("/api/admin/settings");
      setSettings(data.settings);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not load settings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((current) => (current ? { ...current, [key]: value } : current));
  }

  function updateAddressLabel(key: string, value: string) {
    setSettings((current) => {
      if (!current) return current;
      return {
        ...current,
        generalContent: {
          ...current.generalContent,
          addressLabels: { ...(current.generalContent?.addressLabels ?? {}), [key]: value },
        },
      };
    });
  }

  function resetAddressLabels() {
    setSettings((current) =>
      current
        ? { ...current, generalContent: { ...current.generalContent, addressLabels: {} } }
        : current,
    );
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      await apiRequest("/api/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({
          businessName: settings.businessName,
          logo: settings.logo ?? "",
          contactEmail: settings.contactEmail ?? "",
          contactPhone: settings.contactPhone ?? "",
          address: settings.address ?? "",
          storeLatitude: settings.storeLatitude,
          storeLongitude: settings.storeLongitude,
          currency: settings.currency,
          deliveryEnabled: settings.deliveryEnabled,
          storeOpen: settings.storeOpen,
          aboutText: settings.aboutText ?? "",
          deliveryInfo: settings.deliveryInfo ?? "",
          openingHours: settings.openingHours,
          socialLinks: settings.socialLinks,
          testimonials: settings.generalContent?.testimonials ?? [],
          addressLabels: settings.generalContent?.addressLabels ?? {},
        }),
      });
      notify("Store settings saved.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not save settings.", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading && !settings) {
    return <AdminFormPageSkeleton label="Loading store settings" sections={4} />;
  }
  if (error && !settings) {
    return <LoadError message={error} onRetry={() => void load()} />;
  }
  if (!settings) return null;

  const logoSrc = safeImageSrc(settings.logo);

  return (
    <form onSubmit={save} className="space-y-6">
      <div>
        <p className="eyebrow">Configuration</p>
        <h1 className="mt-2 font-display text-3xl">Store settings</h1>
      </div>

      <Card className="p-6">
        <h2 className="font-display text-xl">Business details</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Business name" htmlFor="s-name" required><Input id="s-name" value={settings.businessName} required onChange={(e) => update("businessName", e.target.value)} /></Field>
          <div>
            <p className="label-base">Business logo</p>
            {logoSrc ? (
              <img src={logoSrc} alt={`${settings.businessName} logo`} className="h-28 w-auto max-w-[260px] object-contain sm:h-32 2xl:h-40 2xl:max-w-[320px] 3xl:h-48 3xl:max-w-[400px] 4xl:h-56 4xl:max-w-[480px]" />
            ) : (
              <p className="text-sm text-ash-400">No logo configured</p>
            )}
          </div>
          <Field label="Contact email" htmlFor="s-email"><Input id="s-email" type="email" value={settings.contactEmail ?? ""} onChange={(e) => update("contactEmail", e.target.value)} /></Field>
          <Field label="Contact phone" htmlFor="s-phone"><Input id="s-phone" value={settings.contactPhone ?? ""} onChange={(e) => update("contactPhone", e.target.value)} /></Field>
          <div className="sm:col-span-2">
            <Field
              label="Business location"
              htmlFor="s-address"
              hint="Enter the town, area and landmark customers should use to find you."
            >
              <Textarea id="s-address" value={settings.address ?? ""} onChange={(e) => update("address", e.target.value)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-2">
            <Field label="Latitude (optional)" htmlFor="s-lat" hint="Used only for distance estimates when available."><Input id="s-lat" type="number" step="any" value={settings.storeLatitude ?? ""} onChange={(e) => update("storeLatitude", e.target.value ? Number(e.target.value) : null)} /></Field>
            <Field label="Longitude (optional)" htmlFor="s-lon" hint="Used only for distance estimates when available."><Input id="s-lon" type="number" step="any" value={settings.storeLongitude ?? ""} onChange={(e) => update("storeLongitude", e.target.value ? Number(e.target.value) : null)} /></Field>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-ash-50 p-4 sm:col-span-2">
            <Badge tone="neutral">GHS</Badge>
            <p className="text-xs text-ash-500">Prices are displayed in Ghana cedis (GH₵).</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-xl">Website content</h2>
        <div className="mt-5 space-y-4">
          <Field label="About text" htmlFor="s-about"><Textarea id="s-about" value={settings.aboutText ?? ""} onChange={(e) => update("aboutText", e.target.value)} /></Field>
          <Field label="Delivery information" htmlFor="s-delivery"><Textarea id="s-delivery" value={settings.deliveryInfo ?? ""} onChange={(e) => update("deliveryInfo", e.target.value)} /></Field>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl">Delivery address field labels</h2>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-ash-500">
              Change the words customers see on checkout. Leave a field blank to use its default label.
            </p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={resetAddressLabels}>Reset to defaults</Button>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {addressLabelFields.map((field) => (
            <Field
              key={field.key}
              label={`${field.label} label`}
              htmlFor={`address-label-${field.key}`}
              hint={`Default: ${field.fallback}`}
            >
              <Input
                id={`address-label-${field.key}`}
                value={settings.generalContent?.addressLabels?.[field.key] ?? ""}
                maxLength={80}
                placeholder={field.fallback}
                onChange={(e) => updateAddressLabel(field.key, e.target.value)}
              />
            </Field>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-xl">Opening hours & links</h2>
        <div className="mt-5 space-y-4">
          <div>
            <p className="label-base">Opening hours</p>
            {settings.openingHours.map((entry, index) => (
              <div key={index} className="mb-2 flex gap-2">
                <Input value={entry.day} placeholder="Day" onChange={(e) => { const next = [...settings.openingHours]; next[index] = { ...entry, day: e.target.value }; update("openingHours", next); }} />
                <Input value={entry.hours} placeholder="Hours" onChange={(e) => { const next = [...settings.openingHours]; next[index] = { ...entry, hours: e.target.value }; update("openingHours", next); }} />
                <Button type="button" variant="ghost" onClick={() => update("openingHours", settings.openingHours.filter((_, i) => i !== index))}>Remove</Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => update("openingHours", [...settings.openingHours, { day: "", hours: "" }])}>Add hours</Button>
          </div>
          <div>
            <p className="label-base">Social links</p>
            {settings.socialLinks.map((link, index) => (
              <div key={index} className="mb-2 flex gap-2">
                <Input value={link.label} placeholder="Label" onChange={(e) => { const next = [...settings.socialLinks]; next[index] = { ...link, label: e.target.value }; update("socialLinks", next); }} />
                <Input value={link.url} placeholder="https://…" onChange={(e) => { const next = [...settings.socialLinks]; next[index] = { ...link, url: e.target.value }; update("socialLinks", next); }} />
                <Button type="button" variant="ghost" onClick={() => update("socialLinks", settings.socialLinks.filter((_, i) => i !== index))}>Remove</Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => update("socialLinks", [...settings.socialLinks, { label: "", url: "https://" }])}>Add link</Button>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-xl">Testimonials</h2>
        <p className="mt-2 text-xs text-ash-500">Only add testimonials you have genuinely received from customers.</p>
        <div className="mt-4 space-y-3">
          {(settings.generalContent?.testimonials ?? []).map((testimonial, index) => (
            <div key={index} className="flex flex-wrap gap-2">
              <Input value={testimonial.name} placeholder="Customer name" className="w-48" onChange={(e) => {
                const testimonials = [...(settings.generalContent?.testimonials ?? [])];
                testimonials[index] = { ...testimonial, name: e.target.value };
                update("generalContent", { ...settings.generalContent, testimonials });
              }} />
              <Input value={testimonial.quote} placeholder="Verified quote" className="flex-1" onChange={(e) => {
                const testimonials = [...(settings.generalContent?.testimonials ?? [])];
                testimonials[index] = { ...testimonial, quote: e.target.value };
                update("generalContent", { ...settings.generalContent, testimonials });
              }} />
              <Button type="button" variant="ghost" onClick={() => update("generalContent", { ...settings.generalContent, testimonials: (settings.generalContent?.testimonials ?? []).filter((_, i) => i !== index) })}>Remove</Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => update("generalContent", { ...settings.generalContent, testimonials: [...(settings.generalContent?.testimonials ?? []), { name: "", quote: "" }] })}>Add testimonial</Button>
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-xl">Availability & payments</h2>
        <div className="mt-5 space-y-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-ash-800" checked={settings.storeOpen} onChange={(e) => update("storeOpen", e.target.checked)} /> Store open for orders</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-ash-800" checked={settings.deliveryEnabled} onChange={(e) => update("deliveryEnabled", e.target.checked)} /> Delivery enabled</label>
          <div className="rounded-xl bg-ash-50 p-4">
            <div className="flex items-center gap-2"><Badge tone={paymentEnabledByEnvironment ? "warning" : "neutral"}>{paymentEnabledByEnvironment ? "FLAG ON" : "DISABLED"}</Badge><span className="text-sm font-medium">Online payments</span></div>
            <p className="mt-2 text-xs leading-5 text-ash-500">Payment processing is intentionally disabled for this release. Orders are marked PENDING and payment status is updated manually after confirmation.</p>
          </div>
        </div>
      </Card>

      <div className="flex justify-end"><Button type="submit" size="lg" loading={saving}>Save all settings</Button></div>
    </form>
  );
}
