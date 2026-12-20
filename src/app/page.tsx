import Link from "next/link";
import { ArrowRight, MessageCircle, Sparkles } from "lucide-react";
import { CatalogBrowser } from "@/components/shop/catalog-browser";
import { fetchAllProducts } from "@/lib/data/products.server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await fetchAllProducts();

  return (
    <div>
      <CatalogBrowser
        products={products}
        heading="Fynnestlady Skincare"
        subtitle="Explore verified, herbal-inspired body care, moisturisers, cleansers, and toners crafted for your radiant glow across Ghana."
        showBreadcrumb={false}
      />

      {/* Compact Personal Skincare Advice consultation strip */}
      <section
        aria-labelledby="consultation-strip-title"
        className="border-t border-hairline bg-[#f7f6f4] py-10 sm:py-12"
      >
        <div className="container-page flex flex-col items-start justify-between gap-6 rounded-2xl border border-hairline bg-surface-panel p-6 shadow-sm sm:p-8 md:flex-row md:items-center">
          <div className="max-w-[38rem] space-y-2">
            <p className="m-0 inline-flex items-center gap-1.5 text-caption font-bold uppercase tracking-[0.14em] text-primary">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>12 Years of Personal Skincare Experience</span>
            </p>
            <h2
              id="consultation-strip-title"
              className="font-display m-0 text-subheading text-ink"
            >
              Need Personal Skincare Advice?
            </h2>
            <p className="m-0 text-body-sm text-ink-muted">
              Unsure which cleanser, exfoliating scrub, toner, or moisturiser
              suits your routine best? Message our skincare team for tailored
              product guidance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/contact?topic=skincare-routine"
              className="ui-button rounded-full px-6 py-3 text-utility"
              data-variant="primary"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Ask Our Skincare Team</span>
            </Link>
            <Link
              href="/about"
              className="ui-button rounded-full px-5 py-3 text-utility"
              data-variant="secondary"
            >
              <span>Our Approach</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
