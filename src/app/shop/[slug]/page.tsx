import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronRight,
  MessageCircle,
  ShieldAlert,
  Sparkles,
  Truck,
} from "lucide-react";
import { CONCERN_LABELS } from "@/lib/data/products";
import {
  fetchProductBySlug,
  fetchAllProducts,
} from "@/lib/data/products.server";
import { AddToCart } from "@/components/product/add-to-cart";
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

  const warningsText = Array.isArray(product.warnings)
    ? product.warnings.join(" ")
    : product.warnings;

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
            {/* Left Sticky Square Gallery (capped cleanly so it never explodes on 1920px) */}
            <div className="space-y-4 lg:sticky lg:top-28 lg:col-span-5">
              <div className="relative mx-auto aspect-square w-full max-w-[560px] overflow-hidden rounded-[12px] border border-[#eeeeee] bg-[#f3f4f6]">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  priority
                  quality={95}
                  sizes="(max-width: 1023px) 100vw, 560px"
                  className="object-cover object-center"
                />
                {product.badge && (
                  <span
                    className={[
                      "absolute top-3.5 left-3.5 rounded-full px-3 py-1 text-[11px] font-semibold text-white",
                      product.badge === "bestseller"
                        ? "bg-[#7c184a]"
                        : product.badge === "new"
                          ? "bg-[#8a651c]"
                          : "bg-[#111111]",
                    ].join(" ")}
                  >
                    {product.badge === "bestseller"
                      ? "Bestseller"
                      : product.badge === "new"
                        ? "New"
                        : "Limited"}
                  </span>
                )}
              </div>

              {/* Thumbnail Strip matching Oraimo PDP */}
              <div className="mx-auto flex max-w-[560px] items-center gap-3">
                <div className="relative h-20 w-20 overflow-hidden rounded-[8px] border-2 border-[#111111] bg-[#f3f4f6]">
                  <Image
                    src={product.image}
                    alt={`${product.name} main view`}
                    fill
                    sizes="80px"
                    className="object-cover object-center"
                  />
                </div>
                <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-[8px] border border-[#eeeeee] bg-white p-2">
                  <Image
                    src="/brand/fynnestlady-logo.jpeg"
                    alt="Fynnestlady Skincare official product"
                    width={64}
                    height={64}
                    className="object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Right Buy Box Column */}
            <div className="space-y-5 lg:col-span-7">
              <div className="space-y-3">
                <h1 className="m-0 text-[26px] font-semibold leading-[1.18] tracking-[-0.02em] text-[#111111] sm:text-[32px]">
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

      {/* Structured Product Information Section */}
      <section className="border-t border-[#eeeeee] bg-[#f9f9f9] py-12 sm:py-16">
        <div className="container-page">
          <div className="mx-auto max-w-[1360px] space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e5e5] pb-4">
              <div>
                <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#7c184a]">
                  Formulation &amp; Usage
                </p>
                <h2 className="m-0 mt-1 text-[24px] font-semibold tracking-[-0.02em] text-[#111111]">
                  Product Details
                </h2>
              </div>
              <p className="m-0 text-[13px] text-[#666666]">
                Suitable for:{" "}
                <span className="font-medium capitalize text-[#111111]">
                  {product.skinTypes.join(", ")} skin
                </span>
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {/* Overview & Description */}
              <div className="rounded-[12px] border border-[#eeeeee] bg-white p-6 space-y-3">
                <h3 className="m-0 text-[16px] font-semibold text-[#111111]">
                  About {product.name}
                </h3>
                <p className="m-0 text-[14px] leading-relaxed text-[#555555]">
                  {product.description}
                </p>
                {product.concerns.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {product.concerns.map((concern) => (
                      <Link
                        key={concern}
                        href={`/shop?concern=${concern}`}
                        className="rounded-full border border-[#eeeeee] bg-[#f9f9f9] px-3 py-1 text-[12px] font-medium text-[#333333] no-underline transition-colors hover:border-[#7c184a] hover:text-[#7c184a]"
                      >
                        {CONCERN_LABELS[concern]}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Key Ingredients */}
              <div className="rounded-[12px] border border-[#eeeeee] bg-white p-6 space-y-3">
                <h3 className="m-0 text-[16px] font-semibold text-[#111111]">
                  Key Ingredients
                </h3>
                <div className="flex flex-wrap gap-2">
                  {product.keyIngredients.map((ingredient) => (
                    <span
                      key={ingredient}
                      className="rounded-[8px] border border-[#eeeeee] bg-[#f7f7f7] px-3 py-1.5 text-[13px] font-medium text-[#222222]"
                    >
                      {ingredient}
                    </span>
                  ))}
                </div>
              </div>

              {/* How to Use */}
              <div className="rounded-[12px] border border-[#eeeeee] bg-white p-6 space-y-3">
                <h3 className="m-0 text-[16px] font-semibold text-[#111111]">
                  How to Use
                </h3>
                <ol className="m-0 space-y-2.5 pl-5 text-[14px] leading-relaxed text-[#555555]">
                  {product.howToUse.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>

              {/* Safety & Delivery */}
              <div className="rounded-[12px] border border-[#eeeeee] bg-white p-6 space-y-4">
                <h3 className="m-0 text-[16px] font-semibold text-[#111111]">
                  Safety &amp; Delivery
                </h3>
                <div className="flex items-start gap-3 text-[14px] leading-relaxed text-[#555555]">
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#8a651c]"
                    aria-hidden="true"
                  />
                  <p className="m-0">{warningsText}</p>
                </div>
                <div className="flex items-start gap-3 text-[14px] leading-relaxed text-[#555555]">
                  <Truck
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#7c184a]"
                    aria-hidden="true"
                  />
                  <p className="m-0">{product.delivery}</p>
                </div>
              </div>
            </div>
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
