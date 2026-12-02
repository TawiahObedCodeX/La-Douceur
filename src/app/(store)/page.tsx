import { Suspense } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChefHat, Clock3, MapPin, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { buttonClasses } from "@/components/ui/button";
import { ProductCard } from "@/components/products/product-card";
import { getSession } from "@/lib/auth";
import { LoadingImage } from "@/components/loading/loading-image";
import { LoadingRegion } from "@/components/loading/primitives";
import { ProductGridSkeleton } from "@/components/loading/page-skeletons";

export const dynamic = "force-dynamic";

async function FeaturedProducts({ currency, signedIn }: { currency: string; signedIn: boolean }) {
  const featured = await db.orm.public.Product.where({ isAvailable: true, isFeatured: true, archivedAt: null })
    .include("category")
    .include("variants")
    .orderBy((product) => product.createdAt.asc())
    .limit(3)
    .all();

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {featured.map((product) => (
        <ProductCard key={product.id} product={product} currency={currency} signedIn={signedIn} />
      ))}
    </div>
  );
}

async function PopularProducts({ currency, signedIn }: { currency: string; signedIn: boolean }) {
  const popular = await db.orm.public.Product.where({ isAvailable: true, archivedAt: null })
    .include("category")
    .include("variants")
    .orderBy((product) => product.popularityScore.desc())
    .limit(3)
    .all();

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {popular.map((product) => (
        <ProductCard key={product.id} product={product} currency={currency} signedIn={signedIn} />
      ))}
    </div>
  );
}

function ProductGridFallback() {
  return (
    <LoadingRegion label="Loading products">
      <ProductGridSkeleton count={3} layout="home" />
    </LoadingRegion>
  );
}

export default async function HomePage() {
  const [settings, categories, activeZoneCount, session] = await Promise.all([
    getSettings(),
    db.orm.public.Category.where({ isActive: true })
      .orderBy((category) => category.sortOrder.asc())
      .all(),
    db.orm.public.DeliveryZone.where({ isActive: true })
      .aggregate((agg) => ({ total: agg.count() }))
      .then((result) => result.total),
    getSession(),
  ]);

  const testimonials = settings.generalContent?.testimonials ?? [];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ash-800">
        <div className="absolute inset-0">
          <LoadingImage
            src="/images/hero.jpg"
            alt="A spread of fresh smoothies, lemonades and prepared food"
            fill
            priority
            placeholderClassName="bg-ash-900/40"
            className="object-cover opacity-55"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-linear-to-r from-ash-900/85 via-ash-900/60 to-ash-900/20" />
        </div>
        <div className="page-container relative flex min-h-[560px] flex-col justify-center py-24 text-white sm:min-h-[640px]">
          <div className="max-w-2xl animate-fade-up">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-citrus-300">La Douceur · Food & Beverage</p>
            <h1 className="mt-5 font-display text-4xl leading-[1.1] text-white text-balance sm:text-6xl">
              Fresh Moments.<br />Beautiful Flavours.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-ash-100 sm:text-lg">
              Discover refreshing smoothies, delicious lemonades, freshly prepared pancakes, waffles,
              and wraps made to brighten your day.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/menu" className={buttonClasses("secondary", "lg")}>
                Explore Our Menu <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/cart" className={buttonClasses("outline", "lg", "border-white/40 bg-white/10 text-white hover:bg-white/20")}>
                Order Now
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="page-container section-spacing">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Our menu</p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl">Something for every moment</h2>
          </div>
          <Link href="/menu" className="inline-flex items-center gap-2 text-sm font-medium text-ash-600 hover:text-ash-900">
            View full menu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((category) => (
            <Link key={category.id} href={`/menu?category=${category.slug}`} className="group card-surface overflow-hidden transition-all hover:-translate-y-1 hover:shadow-lift">
              <div className="relative aspect-[4/5] overflow-hidden bg-ash-100">
                {category.image && (
                  <LoadingImage src={category.image} alt={category.name} fill sizes="(max-width: 640px) 100vw, 20vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                )}
              </div>
              <div className="p-4">
                <h3 className="font-display text-lg">{category.name}</h3>
                {category.description && <p className="mt-1 text-xs text-ash-500">{category.description}</p>}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="border-y border-ash-100 bg-white">
        <div className="page-container section-spacing">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Selected for you</p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl">Featured favourites</h2>
            </div>
            <Link href="/menu" className="inline-flex items-center gap-2 text-sm font-medium text-ash-600 hover:text-ash-900">
              Browse everything <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <Suspense fallback={<ProductGridFallback />}>
            <FeaturedProducts currency={settings.currency} signedIn={Boolean(session)} />
          </Suspense>
        </div>
      </section>

      {/* Best sellers */}
      <section className="page-container section-spacing">
        <div className="mb-10">
          <p className="eyebrow">Most popular</p>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl">Best sellers</h2>
        </div>
        <Suspense fallback={<ProductGridFallback />}>
          <PopularProducts currency={settings.currency} signedIn={Boolean(session)} />
        </Suspense>
      </section>

      {/* Why choose us */}
      <section className="bg-ash-800 py-20 text-white">
        <div className="page-container">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-citrus-300">Why La Douceur</p>
          <h2 className="mt-3 font-display text-3xl text-white sm:text-4xl">Thoughtful from order to doorstep</h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Sparkles, title: "Prepared fresh", text: "Items are prepared when you order, with ingredients and allergen information shown on each product." },
              { icon: ChefHat, title: "Choice that fits you", text: "Configure sizes, portions, fillings and extras through options set by the business." },
              { icon: Clock3, title: "Clear progress", text: "Follow each order through preparation and delivery with an easy-to-read status timeline." },
              { icon: MapPin, title: "Flexible delivery", text: "Enter your address manually or optionally share your current location to help us find you." },
            ].map((item) => (
              <div key={item.title}>
                <item.icon className="h-7 w-7 text-citrus-300" strokeWidth={1.6} />
                <h3 className="mt-5 font-display text-xl text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ash-200">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section className="page-container section-spacing">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="relative min-h-[360px] overflow-hidden rounded-card">
            <LoadingImage src="/images/category-smoothies.jpg" alt="Freshly prepared drinks" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
          </div>
          <div>
            <p className="eyebrow">About us</p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl">A little sweetness in every day</h2>
            <p className="mt-5 leading-7 text-ash-600">
              {settings.aboutText ||
                "La Douceur brings together refreshing drinks and comforting food, prepared with care and delivered to your door."}
            </p>
            <Link href="/about" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-ash-800 hover:gap-3">
              Learn more <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* How ordering works */}
      <section className="border-y border-ash-100 bg-white py-20">
        <div className="page-container">
          <p className="eyebrow">How ordering works</p>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl">Four simple steps</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {[
              ["01", "Browse the menu", "Explore categories, search and read full product details."],
              ["02", "Build your order", "Choose your options, extras and quantities."],
              ["03", "Share delivery details", "Enter your address manually or optionally use your location."],
              ["04", "Track your order", "Submit your request and follow its progress to delivery."],
            ].map(([number, title, text]) => (
              <div key={number} className="rounded-card border border-ash-100 bg-ash-50/50 p-6">
                <span className="font-display text-3xl text-citrus-400">{number}</span>
                <h3 className="mt-4 font-display text-lg">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-ash-500">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Delivery info */}
      <section className="page-container section-spacing">
        <div className="grid gap-8 rounded-card border border-ash-100 bg-white p-8 md:grid-cols-[1fr_1fr] md:p-12">
          <div>
            <p className="eyebrow">Delivery</p>
            <h2 className="mt-3 font-display text-3xl">Where we deliver</h2>
            <p className="mt-4 leading-7 text-ash-600">
              {settings.deliveryInfo ||
                "Delivery availability and charges are configured by the business. Where no delivery zone matches your address, availability requires confirmation."}
            </p>
            {activeZoneCount === 0 && (
              <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                <CheckCircle2 className="h-4 w-4" /> Delivery zones have not been configured yet — availability will be confirmed with you.
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-4 self-center">
            <div className="rounded-xl bg-ash-50 p-5">
              <p className="text-xs uppercase tracking-wider text-ash-400">Delivery charges</p>
              <p className="mt-2 text-sm font-medium text-ash-700">Set by your address</p>
            </div>
            <div className="rounded-xl bg-ash-50 p-5">
              <p className="text-xs uppercase tracking-wider text-ash-400">Payment</p>
              <p className="mt-2 text-sm font-medium text-ash-700">Arranged after confirmation</p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials — only rendered when genuine entries are configured by the business */}
      {testimonials.length > 0 && (
        <section className="bg-ash-50 py-20">
          <div className="page-container">
            <p className="eyebrow">Kind words</p>
            <h2 className="mt-3 font-display text-3xl">From our customers</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {testimonials.map((testimonial) => (
                <blockquote key={`${testimonial.name}-${testimonial.quote}`} className="card-surface p-6">
                  <p className="text-sm leading-7 text-ash-700">“{testimonial.quote}”</p>
                  <footer className="mt-4 text-xs font-semibold uppercase tracking-wider text-ash-500">{testimonial.name}</footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Contact CTA */}
      <section className="page-container section-spacing">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-card bg-ash-800 px-8 py-10 text-white md:px-12">
          <div>
            <h2 className="font-display text-3xl text-white">Ready when you are</h2>
            <p className="mt-2 text-sm text-ash-200">Browse the menu and place your order in a few minutes.</p>
          </div>
          <Link href="/menu" className={buttonClasses("secondary", "lg")}>
            Order Now <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
