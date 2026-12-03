"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Package, ListPlus, Tags, ShoppingCart, Users, MapPinned, MessageCircle, Settings2, Menu, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { safeImageSrc } from "@/lib/images";
import { LogoutButton } from "@/components/account/account-actions";

const nav = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/products/addons", label: "Add-ons", icon: ListPlus },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/delivery", label: "Delivery Zones", icon: MapPinned },
  { href: "/admin/chatbot", label: "Virtual Assistant", icon: MessageCircle },
  { href: "/admin/settings", label: "Store Settings", icon: Settings2 },
];

export function AdminShell({
  children,
  adminName,
  businessName,
  logo,
}: {
  children: React.ReactNode;
  adminName: string;
  businessName: string;
  logo?: string | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const logoSrc = safeImageSrc(logo);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="min-h-screen bg-ash-50/60">
      <header className="sticky top-0 z-50 h-14 border-b border-ash-100 bg-white 2xl:h-16 3xl:h-18 4xl:h-20">
        <div className="mx-auto flex h-full w-full max-w-[1440px] items-center justify-between gap-3 px-3 sm:px-5 2xl:max-w-[1680px] 3xl:max-w-[1920px] 4xl:max-w-none 4xl:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="shrink-0 rounded-lg p-2 text-ash-600 hover:bg-ash-100 lg:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label={open ? "Close admin navigation" : "Open admin navigation"}
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href="/" className="flex min-w-0 items-center gap-2" aria-label={`${businessName} home`}>
              {logoSrc ? (
                <img src={logoSrc} alt={`${businessName} logo`} className="h-8 w-auto max-w-[90px] object-contain 2xl:h-10 2xl:max-w-[110px] 3xl:h-12 3xl:max-w-[130px] 4xl:h-14 4xl:max-w-[150px]" />
              ) : (
                <span className="truncate font-display text-base text-ash-800 sm:text-lg 2xl:text-xl 3xl:text-2xl 4xl:text-3xl">{businessName}</span>
              )}
              <span className="font-sans text-[11px] text-ash-400 2xl:text-sm 3xl:text-base 4xl:text-lg">Admin</span>
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden text-xs text-ash-500 md:block 2xl:text-sm 3xl:text-base 4xl:text-lg">{adminName}</span>
            <LogoutButton />
          </div>
        </div>
      </header>

      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-x-0 bottom-0 top-14 z-30 bg-ash-900/30 lg:hidden 2xl:top-16 3xl:top-18 4xl:top-20"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex w-full">
        <aside
          className={cn(
            "z-40 w-72 shrink-0 border-r border-ash-100 bg-white px-3 py-5 2xl:w-80 2xl:px-4 2xl:py-6 3xl:w-[22rem] 3xl:px-5 3xl:py-7 4xl:w-[25rem] 4xl:px-6 4xl:py-8",
            "lg:sticky lg:top-14 lg:block lg:h-[calc(100vh-3.5rem)] lg:overflow-y-auto 2xl:top-16 2xl:h-[calc(100vh-4rem)] 3xl:top-18 3xl:h-[calc(100vh-4.5rem)] 4xl:top-20 4xl:h-[calc(100vh-5rem)]",
            open ? "fixed bottom-0 left-0 top-14 block w-72 shadow-lift lg:static lg:shadow-none 2xl:top-16 3xl:top-18 4xl:top-20" : "hidden",
          )}
        >
          <nav className="space-y-1.5 2xl:space-y-2 3xl:space-y-3 4xl:space-y-4" aria-label="Administration">
            {nav.map((item) => {
              const active = nav
                .filter((candidate) => pathname === candidate.href || pathname.startsWith(`${candidate.href}/`))
                .sort((a, b) => b.href.length - a.href.length)[0]?.href === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors 2xl:gap-4 2xl:px-4 2xl:py-3 2xl:text-lg 3xl:gap-5 3xl:px-5 3xl:py-4 3xl:text-xl 4xl:gap-6 4xl:px-6 4xl:py-5 4xl:text-2xl",
                    active ? "bg-ash-800 text-white" : "text-ash-600 hover:bg-ash-50 hover:text-ash-900",
                  )}
                >
                  <item.icon className="h-5 w-5 shrink-0 2xl:h-6 2xl:w-6 3xl:h-7 3xl:w-7 4xl:h-8 4xl:w-8" /> {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-8 border-t border-ash-100 px-3 pt-5 2xl:px-4 3xl:mt-10 3xl:px-5 3xl:pt-6 4xl:mt-12 4xl:px-6 4xl:pt-8">
            <Link href="/" className="text-sm text-ash-500 underline 2xl:text-base 3xl:text-lg 4xl:text-xl">View storefront</Link>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1440px] px-3 py-5 sm:px-5 sm:py-6 lg:px-7 2xl:max-w-[1680px] 2xl:px-10 2xl:py-9 3xl:max-w-[1920px] 3xl:px-12 3xl:py-12 4xl:max-w-none 4xl:px-16 4xl:py-16">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
