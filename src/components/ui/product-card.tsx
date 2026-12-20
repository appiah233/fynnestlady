"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ShoppingBag } from "lucide-react";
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
    className: "bg-[#29221e] text-white",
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

  const sizesLabel =
    product.variants?.length > 1
      ? product.variants.map((v) => v.size).join(" / ")
      : defaultVariant?.size;

  const topIngredients = (product.keyIngredients ?? []).slice(0, 2).join(", ");
  const specLine = [sizesLabel, topIngredients].filter(Boolean).join(" • ");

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
    ? "bg-danger"
    : isLowStock
      ? "bg-accent"
      : "bg-success";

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
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-hairline bg-surface-panel transition-all duration-200 hover:border-[#c8bbb0] hover:shadow-md">
      {/* Light-neutral square image stage */}
      <Link
        href={`/shop/${product.slug}`}
        aria-label={`View ${product.name}`}
        className="relative block aspect-square w-full overflow-hidden bg-[#f4f3f1] no-underline"
      >
        {imageSrc ? (
          <Image
            src={imageSrc}
            alt={product.name}
            fill
            sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center p-6 text-center text-caption text-ink-muted"
            aria-hidden="true"
          >
            <span>Verified image pending</span>
          </div>
        )}

        {badgeMeta && (
          <span
            className={[
              "absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-[0.68rem] font-bold tracking-wide shadow-sm",
              badgeMeta.className,
            ].join(" ")}
          >
            {badgeMeta.label}
          </span>
        )}
      </Link>

      {/* Card body */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5 sm:p-4">
        <div className="space-y-1.5">
          {/* Status + category meta row (real data only) */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.72rem] text-ink-muted">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <span
                className={["h-2 w-2 rounded-full", stockDotClass].join(" ")}
                aria-hidden="true"
              />
              {stockLabel}
            </span>
            {product.category && (
              <>
                <span aria-hidden="true">&bull;</span>
                <span className="font-semibold text-primary">
                  {product.category}
                </span>
              </>
            )}
          </div>

          {/* Product title */}
          <h3 className="m-0 line-clamp-2 text-[0.95rem] font-bold leading-snug text-ink sm:text-base">
            <Link
              href={`/shop/${product.slug}`}
              className="no-underline transition-colors hover:text-primary"
            >
              {product.name}
            </Link>
          </h3>

          {/* 1-line highlight/spec with subtle bottom border */}
          <p className="m-0 truncate border-b border-hairline pb-2.5 text-[0.76rem] text-ink-muted">
            {specLine || product.subtitle || "Verified Fynnestlady skincare"}
          </p>
        </div>

        <div className="space-y-2.5 pt-0.5">
          {/* Price row */}
          <div className="flex flex-wrap items-baseline gap-2">
            {displayPrice ? (
              <>
                <p className="m-0 text-base font-bold text-ink sm:text-lg">
                  {product.variants?.length > 1 ? `From ${displayPrice}` : displayPrice}
                </p>
                {product.compareAtPrice &&
                  product.compareAtPrice > product.price && (
                    <span className="text-caption text-ink-muted line-through">
                      {formatPrice(product.compareAtPrice)}
                    </span>
                  )}
              </>
            ) : (
              <span className="text-caption text-ink-muted">Price pending</span>
            )}
          </div>

          {/* Concern pill + action row */}
          <div className="flex flex-col gap-2">
            {primaryConcern && (
              <div>
                <span className="inline-block rounded-full bg-surface-muted px-2.5 py-0.5 text-[0.7rem] font-semibold text-ink-muted">
                  {primaryConcern}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleQuickAdd}
                disabled={isOutOfStock}
                aria-live="polite"
                className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-[0.78rem] font-bold text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {added ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Added ✓</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isOutOfStock ? "Out of Stock" : "Add to Bag"}</span>
                  </>
                )}
              </button>

              <Link
                href={`/shop/${product.slug}`}
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-hairline px-2.5 py-2 text-[0.76rem] font-bold text-ink no-underline transition-colors hover:border-primary hover:text-primary"
              >
                Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
