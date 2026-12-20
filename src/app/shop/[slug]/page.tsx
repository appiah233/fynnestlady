import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight, MessageCircle, Sparkles } from "lucide-react";
import { CONCERN_LABELS } from "@/lib/data/products";
import {
  fetchProductBySlug,
  fetchAllProducts,
} from "@/lib/data/products.server";
import { AddToCart } from "@/components/product/add-to-cart";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductTabs } from "@/components/product/product-tabs";
import { ProductCard } from "@/components/ui/product-card";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, allProducts] = await Promise.all([
    fetchProductBySlug(slug),
    fetchAllProducts(),
  ]);

  if (!product) {
    notFound();
  }

  const primaryConcernLabel = product.concerns[0]
    ? CONCERN_LABELS[product.concerns[0]]
    : null;

  const relatedProducts = allProducts
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="bg-white pb-20">
      {/* Compact Oraimo-Style Breadcrumb Bar */}
      <div className="border-b border-[#eeeeee] bg-white">
        <div className="container-page py-3.5">
          <nav
            className="flex flex-wrap items-center gap-1.5 text-[13px] text-[#666666]"
            aria-label="Breadcrumb"
          >
            <Link
              href="/"
              className="text-[#666666] no-underline transition-colors hover:text-[#111111]"
            >
              Home
            </Link>
            <span className="text-[#bbbbbb]" aria-hidden="true">
              &raquo;
            </span>
            <Link
              href="/shop"
              className="text-[#666666] no-underline transition-colors hover:text-[#111111]"
            >
              Shop
            </Link>
            <span className="text-[#bbbbbb]" aria-hidden="true">
              &raquo;
            </span>
            <Link
              href={`/shop?category=${encodeURIComponent(product.category)}`}
              className="text-[#666666] no-underline transition-colors hover:text-[#111111]"
            >
              {product.category}
            </Link>
            <span className="text-[#bbbbbb]" aria-hidden="true">
              &raquo;
            </span>
            <span className="font-medium text-[#111111]">{product.name}</span>
          </nav>
        </div>
      </div>

      {/* Main Oraimo-Style 2-Column Product Showcase */}
      <section className="py-8 sm:py-10 lg:py-12">
        <div className="container-page">
          <div className="mx-auto grid max-w-[1360px] items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Left Interactive Sticky Square Gallery */}
            <ProductGallery
              productName={product.name}
              image={product.image}
              badge={product.badge}
            />

            {/* Right Buy Box Column */}
            <div className="space-y-5 lg:col-span-7">
              <div className="space-y-3">
                <h1 className="m-0 text-[28px] font-bold leading-[1.16] tracking-[-0.02em] text-[#111111] sm:text-[35px]">
                  {product.name}
                </h1>

                {product.subtitle && (
                  <p className="m-0 text-[15px] font-normal text-[#666666]">
                    {product.subtitle}
                  </p>
                )}

                {/* Category / Concern Amber Pill + Direct Consultation Link */}
                <div className="flex flex-wrap items-center gap-3 pt-0.5">
                  <Link
                    href={`/shop?category=${encodeURIComponent(product.category)}`}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#f1dfc5] bg-[#fffaf2] px-2.5 py-1 text-[12px] font-medium !text-[#9a5f14] no-underline transition-colors hover:bg-[#fdf1dc]"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {product.category}
                      {primaryConcernLabel ? ` · ${primaryConcernLabel}` : ""}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>

                  <Link
                    href={`/contact?topic=product-inquiry&product=${product.slug}`}
                    className="inline-flex items-center gap-1 text-[13px] font-normal text-[#666666] no-underline transition-colors hover:text-[#7c184a] hover:underline"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ask about this product &rsaquo;</span>
                  </Link>
                </div>
              </div>

              <AddToCart product={product} />
            </div>
          </div>
        </div>
      </section>

      {/* Oraimo-Style Tabbed Product Details & Specifications */}
      <section className="border-t border-[#eeeeee] bg-[#f9f9f9] py-12 sm:py-16">
        <div className="container-page">
          <div className="mx-auto max-w-[1360px]">
            <ProductTabs product={product} />
          </div>
        </div>
      </section>

      {/* Oraimo-Style "You May Also Like" 4-Column Product Grid */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-[#eeeeee] bg-white py-12 sm:py-16">
          <div className="container-page">
            <div className="mx-auto max-w-[1360px] space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="m-0 text-[24px] font-semibold tracking-[-0.02em] text-[#111111]">
                  You May Also Like
                </h2>
                <Link
                  href="/shop"
                  className="text-[14px] font-medium text-[#111111] no-underline hover:text-[#7c184a] hover:underline"
                >
                  View all &rsaquo;
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-x-4 gap-y-6 min-[420px]:grid-cols-2 lg:grid-cols-4">
                {relatedProducts.map((related) => (
                  <ProductCard key={related.id} product={related} />
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
