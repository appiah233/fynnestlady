import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { CatalogBrowser } from "@/components/shop/catalog-browser";
import { fetchAllProducts } from "@/lib/data/products.server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await fetchAllProducts();

  return (
    <div className="bg-white">
      <CatalogBrowser
        products={products}
        heading="Fynnestlady Skincare"
        subtitle="Explore verified, herbal-inspired body care, moisturisers, cleansers, and toners delivered across Ghana and internationally."
        showBreadcrumb
      />

      {/* Compact Personal Skincare Advice consultation strip */}
      <section
        aria-labelledby="consultation-strip-title"
        className="border-t border-[#eeeeee] bg-[#f9f9f9] py-10"
      >
        <div className="container-page flex flex-col items-start justify-between gap-6 rounded-[12px] border border-[#eeeeee] bg-white p-6 sm:p-8 md:flex-row md:items-center">
          <div className="max-w-[36rem] space-y-1.5">
            <p className="m-0 text-[12px] font-semibold uppercase tracking-wider text-[#7c184a]">
              12 Years of Personal Skincare Experience
            </p>
            <h2
              id="consultation-strip-title"
              className="m-0 text-[22px] font-semibold tracking-tight text-[#111111]"
            >
              Need Personal Skincare Advice?
            </h2>
            <p className="m-0 text-[14px] text-[#666666]">
              Unsure which cleanser, exfoliating scrub, toner, or moisturiser
              suits your routine best? Message our team for tailored product
              guidance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/contact?topic=skincare-routine"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-[14px] font-medium !text-white no-underline transition-colors hover:bg-[#7c184a] hover:!text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Ask Our Skincare Team</span>
            </Link>
            <Link
              href="/about"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-[#dddddd] px-5 text-[14px] font-medium text-[#111111] no-underline transition-colors hover:border-[#111111] hover:text-[#111111]"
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
