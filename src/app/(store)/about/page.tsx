import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { buttonClasses } from "@/components/ui/button";
import { LoadingImage } from "@/components/loading/loading-image";

export const metadata = { title: "About Us" };

export default async function AboutPage() {
  const settings = await getSettings();
  return (
    <div className="page-container section-spacing">
      <div className="mx-auto max-w-3xl text-center">
        <p className="eyebrow">About La Douceur</p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl">Fresh moments, beautifully prepared</h1>
        <p className="mt-6 leading-8 text-ash-600">
          {settings.aboutText ||
            "La Douceur brings together refreshing drinks and comforting food, prepared with care and delivered to your door."}
        </p>
      </div>

      <div className="mt-14 grid items-center gap-10 lg:grid-cols-2">
        <div className="relative min-h-[380px] overflow-hidden rounded-card">
          <LoadingImage src="/images/hero.jpg" alt="Fresh food and drinks prepared by La Douceur" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
        </div>
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-2xl">What we offer</h2>
            <p className="mt-3 leading-7 text-ash-600">
              Smoothies, lemonades, pancakes, waffles and wraps — each item shows its ingredients, allergen
              information and preparation time so you can order with confidence.
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl">How we serve you</h2>
            <p className="mt-3 leading-7 text-ash-600">
              Choose from options configured by the business, enter your delivery address, and follow your
              order from placement through to delivery.
            </p>
          </div>
          <Link href="/menu" className={buttonClasses("primary")}>
            Explore the menu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
