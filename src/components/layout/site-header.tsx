"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, ShoppingBag, UserRound, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonClasses } from "@/components/ui/button";
import { safeImageSrc } from "@/lib/images";

const links = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/about", label: "About Us" },
  { href: "/orders/track", label: "Track Order" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({
  cartCount,
  signedIn,
  isAdmin,
  businessName,
  logo,
}: {
  cartCount: number;
  signedIn: boolean;
  isAdmin: boolean;
  businessName: string;
  logo?: string | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const logoSrc = safeImageSrc(logo);

  return (
    <header className="sticky top-0 z-50 border-b border-ash-100 bg-white/95 backdrop-blur">
      <div className="page-container flex h-[72px] items-center justify-between gap-4">
        <Link href="/" className="group flex min-w-0 items-center gap-2.5" aria-label={`${businessName} home`}>
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={`${businessName} logo`}
              className="h-9 w-auto max-w-[130px] object-contain sm:h-10 sm:max-w-[150px]"
            />
          ) : (
            <>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ash-800 font-display text-lg text-white">
                L
              </span>
              <span className="font-display text-xl tracking-tight text-ash-800 transition-colors group-hover:text-ash-500">
                {businessName}
              </span>
            </>
          )}
        </Link>

        <nav className="hidden items-center gap-5 md:flex lg:gap-7 xl:gap-8" aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "whitespace-nowrap text-sm font-medium transition-colors hover:text-ash-900",
                pathname === link.href ? "text-ash-900" : "text-ash-500",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-ash-700 transition-colors hover:bg-ash-100"
            aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}
          >
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ash-800 px-1 text-[10px] font-bold text-white">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </Link>
          <Link
            href={isAdmin ? "/admin/dashboard" : signedIn ? "/account" : "/account/login"}
            className={buttonClasses("outline", "sm", "hidden sm:inline-flex")}
          >
            <UserRound className="h-4 w-4" />
            {isAdmin ? "Dashboard" : signedIn ? "Account" : "Sign In"}
          </Link>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ash-700 hover:bg-ash-100 md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-ash-100 bg-white px-4 py-4 md:hidden" aria-label="Mobile navigation">
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ash-700 hover:bg-ash-50"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href={isAdmin ? "/admin/dashboard" : signedIn ? "/account" : "/account/login"}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-ash-700 hover:bg-ash-50"
            >
              {isAdmin ? "Dashboard" : signedIn ? "My Account" : "Sign In"}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
