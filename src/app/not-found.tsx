import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="page-container flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 font-display text-4xl">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-sm text-ash-500">The page may have moved or no longer exists.</p>
      <Link href="/" className={`${buttonClasses("primary")} mt-8`}>Return home</Link>
    </div>
  );
}
