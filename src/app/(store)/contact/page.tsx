import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { buttonClasses } from "@/components/ui/button";

export const metadata = { title: "Contact" };

export default async function ContactPage() {
  const settings = await getSettings();
  const items = [
    { icon: Mail, label: "Email", value: settings.contactEmail },
    { icon: Phone, label: "Phone", value: settings.contactPhone },
    { icon: MapPin, label: "Address", value: settings.address },
  ].filter((item) => Boolean(item.value));

  return (
    <div className="page-container section-spacing">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">Contact</p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl">We&apos;re here to help</h1>
        <p className="mt-5 leading-7 text-ash-600">
          {settings.deliveryInfo ||
            "Delivery availability is confirmed by the business. For questions about an existing order, use the tracking page or contact us using the details below."}
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {items.length > 0 ? (
            items.map((item) => (
              <div key={item.label} className="card-surface p-6">
                <item.icon className="h-6 w-6 text-ash-500" strokeWidth={1.6} />
                <p className="mt-4 text-xs uppercase tracking-wider text-ash-400">{item.label}</p>
                <p className="mt-1 text-sm font-medium text-ash-800">{item.value}</p>
              </div>
            ))
          ) : (
            <div className="card-surface p-6 sm:col-span-3">
              Contact details have not been published yet. Please check back soon or use your order&apos;s tracking page.
            </div>
          )}
        </div>

        {settings.openingHours.length > 0 && (
          <div className="mt-10 card-surface p-6">
            <h2 className="font-display text-xl">Opening hours</h2>
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              {settings.openingHours.map((entry) => (
                <div key={entry.day} className="flex justify-between border-b border-ash-100 py-2">
                  <dt className="text-ash-500">{entry.day}</dt>
                  <dd className="font-medium text-ash-800">{entry.hours}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/orders/track" className={buttonClasses("primary")}>Track an order</Link>
          <Link href="/menu" className={buttonClasses("outline")}>Browse the menu</Link>
        </div>
      </div>
    </div>
  );
}
