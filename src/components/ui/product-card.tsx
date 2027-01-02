"use client";

import { useState } from "react";
import Image from "next/image";
import { protectedPhotoSrc } from "@/lib/data/catalogue-images";
import Link from "next/link";
import { Check, ChevronRight, Droplets } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { CONCERN_LABELS, type Product } from "@/lib/data/products";
import { formatPrice } from "@/lib/utils";

const BADGE_STYLES: Record<
  NonNullable<Product["badge"]>,
  { label: string; className: string }
> = {
  bestseller: {
    label: "Bestseller",
    className: "bg-[#7c184a] text-white",
  },
  new: {
    label: "New",
    className: "bg-[#8a651c] text-white",
  },
  limited: {
    label: "Limited",
    className: "bg-[#111111] text-white",
  },
};

export function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const defaultVariant = product.variants?.[0];
  const rawPrice =
    typeof product.price === "number"
      ? product.price
      : (defaultVariant as { price?: number; priceMinor?: number } | undefined)
          ?.price ??
        (defaultVariant as { priceMinor?: number } | undefined)?.priceMinor;

  const displayPrice =
    typeof rawPrice === "number" ? formatPrice(rawPrice) : null;

  const sizeLabel =
    product.variants?.length > 1
      ? product.variants.map((v) => v.size).join(" / ")
      : defaultVariant?.size;

  const keyHighlights =
    (product.keyIngredients ?? []).slice(0, 3).join(", ") ||
    product.subtitle ||
    "Verified Fynnestlady formulation";

  const imageSrc =
    (product as { imageUrl?: string | null }).imageUrl || product.image || null;

  const isOutOfStock = product.stockStatus === "out-of-stock";
  const isLowStock = product.stockStatus === "low";

  const stockLabel = isOutOfStock
    ? "Out of Stock"
    : isLowStock
      ? "Low Stock"
      : "In Stock";

  const stockDotClass = isOutOfStock
    ? "bg-[#a12535]"
    : isLowStock
      ? "bg-[#8a651c]"
      : "bg-[#286747]";

  const primaryConcern = product.concerns?.[0]
    ? CONCERN_LABELS[product.concerns[0]] ?? product.concerns[0]
    : null;

  const badgeMeta = product.badge ? BADGE_STYLES[product.badge] : null;

  const handleQuickAdd = () => {
    if (isOutOfStock) return;
    const variantId = defaultVariant?.id ?? product.id;
    addItem(product, variantId, 1);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[14px] border border-[#eeeeee] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#dcdcdc] hover:shadow-[0_14px_34px_rgba(17,17,17,0.08)]">
      {/* Image stage (item-container) */}
      <Link
        href={`/shop/${product.slug}`}
        aria-label={`View ${product.name}`}
        className="relative block aspect-square w-full overflow-hidden bg-[#f3f4f6] no-underline"
      >
        {imageSrc ? (
          <Image
            src={protectedPhotoSrc(imageSrc)}
            alt={product.name}
            fill
            sizes="(max-width: 639px) 50vw, (max-width: 1023px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center p-6 text-center text-[12px] text-[#666666]"
            aria-hidden="true"
          >
            <span>Verified image pending</span>
          </div>
        )}

        {/* Top-left badge */}
        {badgeMeta && (
          <span
            className={[
              "absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
              badgeMeta.className,
            ].join(" ")}
          >
            {badgeMeta.label}
          </span>
        )}

        {/* Bottom-left crisp white status chip (real data only) */}
        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-[4px] bg-white/95 px-2 py-0.5 text-[12px] font-medium text-[#111111] shadow-xs">
          <span
            className={["h-2 w-2 rounded-full", stockDotClass].join(" ")}
            aria-hidden="true"
          />
          <span>{stockLabel}</span>
          {sizeLabel && (
            <>
              <span className="text-[#999999]" aria-hidden="true">
                &bull;
              </span>
              <span className="text-[#555555]">{sizeLabel}</span>
            </>
          )}
        </span>
      </Link>

      {/* Content (item-content) */}
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <h3 className="m-0 line-clamp-2 text-[16px] font-normal leading-[1.32] text-[#222222] sm:text-[18px]">
          <Link
            href={`/shop/${product.slug}`}
            className="no-underline transition-colors hover:text-[#7c184a]"
          >
            {product.name}
          </Link>
        </h3>

        {/* Spec highlight row with circular dark icon */}
        <div className="flex items-center gap-1.5">
          <span
            className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white"
            aria-hidden="true"
          >
            <Droplets className="h-2.5 w-2.5" />
          </span>
          <p className="m-0 truncate text-[12px] text-[#666666]">
            {keyHighlights}
          </p>
        </div>

        {/* Price row */}
        <div className="flex flex-wrap items-baseline gap-2 pt-0.5">
          {displayPrice ? (
            <>
              <p className="m-0 text-[18px] font-semibold tracking-tight text-[#111111]">
                {displayPrice}
              </p>
              {product.compareAtPrice &&
                product.compareAtPrice > product.price && (
                  <>
                    <span className="text-[13px] text-[#999999] line-through">
                      {formatPrice(product.compareAtPrice)}
                    </span>
                    <span className="rounded-full bg-[#f7eaf0] px-2 py-0.5 text-[11px] font-semibold text-[#7c184a]">
                      -{Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)}%
                    </span>
                  </>
                )}
            </>
          ) : (
            <span className="text-[13px] text-[#666666]">Price pending</span>
          )}
        </div>

        {/* Category / Concern rank pill */}
        {(product.category || primaryConcern) && (
          <Link
            href={`/shop?category=${encodeURIComponent(product.category)}`}
            className="inline-flex w-fit items-center gap-1 rounded-[6px] border border-[#f1dfc5] bg-[#fffaf2] px-2 py-0.5 text-[11px] font-medium text-[#9a5f14] no-underline transition-colors hover:border-[#8a651c] hover:text-[#7c184a]"
          >
            <span>
              {[product.category, primaryConcern].filter(Boolean).join(" • ")}
            </span>
            <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
          </Link>
        )}

        {/* Bottom action bar */}
        <div className="mt-auto flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={isOutOfStock}
            aria-live="polite"
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#111111] px-3 text-[13px] font-medium text-white transition-colors hover:bg-[#7c184a] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {added ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Added</span>
              </>
            ) : (
              <span>{isOutOfStock ? "Out of Stock" : "Add to Bag"}</span>
            )}
          </button>

          <Link
            href={`/shop/${product.slug}`}
            className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#dddddd] px-3.5 text-[13px] font-medium text-[#111111] no-underline transition-colors hover:border-[#111111] hover:text-[#111111]"
          >
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}
