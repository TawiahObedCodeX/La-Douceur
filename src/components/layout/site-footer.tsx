import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { safeImageSrc } from "@/lib/images";

export async function SiteFooter() {
  const settings = await getSettings();
  const social = settings.socialLinks ?? [];
  const logoSrc = safeImageSrc(settings.logo);

  return (
    <footer className="mt-auto border-t border-ash-100 bg-white">
      <div className="page-container grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          {logoSrc ? (
            <img src={logoSrc} alt={`${settings.businessName} logo`} className="h-14 w-auto max-w-[180px] object-contain" />
          ) : (
            <p className="font-display text-2xl text-ash-800">{settings.businessName}</p>
          )}
          <p className="mt-3 max-w-xs text-sm leading-6 text-ash-500">
            Freshly prepared smoothies, lemonades, pancakes, waffles and wraps — made to brighten your day.
          </p>
        </div>
        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-ash-700">Explore</h3>
          <ul className="space-y-2 text-sm text-ash-500">
            <li><Link className="hover:text-ash-800" href="/">Home</Link></li>
            <li><Link className="hover:text-ash-800" href="/menu">Menu</Link></li>
            <li><Link className="hover:text-ash-800" href="/about">About Us</Link></li>
            <li><Link className="hover:text-ash-800" href="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-ash-700">Orders</h3>
          <ul className="space-y-2 text-sm text-ash-500">
            <li><Link className="hover:text-ash-800" href="/cart">Your Cart</Link></li>
            <li><Link className="hover:text-ash-800" href="/orders/track">Track an Order</Link></li>
            <li><Link className="hover:text-ash-800" href="/account">Order History</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-ash-700">Get in touch</h3>
          <ul className="space-y-2 text-sm text-ash-500">
            {settings.contactEmail && <li>{settings.contactEmail}</li>}
            {settings.contactPhone && <li>{settings.contactPhone}</li>}
            {settings.address && <li>{settings.address}</li>}
            {!settings.contactEmail && !settings.contactPhone && !settings.address && (
              <li>Contact details will be published once configured.</li>
            )}
            {social.map((item) => (
              <li key={item.url}>
                <a href={item.url} target="_blank" rel="noreferrer" className="hover:text-ash-800">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-ash-100 py-5 text-center text-xs text-ash-400">
        © {new Date().getFullYear()} {settings.businessName}. All rights reserved.
      </div>
    </footer>
  );
}
