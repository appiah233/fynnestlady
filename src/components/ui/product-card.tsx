"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { CONCERN_LABELS, type Product } from "@/lib/data/products";
import { formatPrice } from "@/lib/utils";

const BADGE_LABELS: Record<NonNullable<Product["badge"]>, string> = {
  new: "New",
  bestseller: "Bestseller",
  limited: "Limited",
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
    typeof rawPrice === "number"
      ? product.variants?.length > 1
        ? `From ${formatPrice(rawPrice)}`
        : formatPrice(rawPrice)
      : null;

  const sizesLabel =
    product.variants?.length > 1
      ? product.variants.map((v) => v.size).join(" / ")
      : defaultVariant?.size;

  const imageSrc =
    (product as { imageUrl?: string | null }).imageUrl || product.image || null;

  const isOutOfStock = product.stockStatus === "out-of-stock";
  const stockLabel = isOutOfStock
    ? "Out of Stock"
    : product.stockStatus === "low"
      ? "Low Stock"
      : "In Stock";

  const handleQuickAdd = () => {
    if (isOutOfStock) return;
    const variantId = defaultVariant?.id ?? product.id;
    addItem(product, variantId, 1);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <article className="ui-card ui-card--raised group flex h-full flex-col transition-shadow duration-200 hover:shadow-md">
      <Link
        href={`/shop/${product.slug}`}
        aria-label={`View ${product.name}`}
        className="relative block aspect-[4/5] w-full overflow-hidden bg-surface-muted no-underline"
      >
        {imageSrc ? (
          <Image
            src={imageSrc}
            alt={product.name}
            fill
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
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

        {product.badge && (
          <span className="absolute top-3 left-3 rounded-full bg-primary px-2.5 py-1 text-[0.7rem] font-bold tracking-wide text-primary-foreground shadow-sm">
            {BADGE_LABELS[product.badge]}
          </span>
        )}

        <span
          className={[
            "absolute top-3 right-3 rounded-full px-2.5 py-1 text-[0.7rem] font-bold tracking-wide shadow-sm",
            isOutOfStock
              ? "border border-danger/30 bg-surface/95 text-danger"
              : product.stockStatus === "low"
                ? "border border-accent/30 bg-accent-soft text-accent"
                : "border border-hairline bg-surface/95 text-success",
          ].join(" ")}
        >
          {stockLabel}
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:p-5">
        <div className="space-y-1.5">
          {product.category && (
            <p className="m-0 text-caption font-bold uppercase tracking-wider text-primary">
              {product.category}
            </p>
          )}
          <h3 className="font-display m-0 text-[1.2rem] leading-snug text-ink sm:text-[1.3rem]">
            <Link
              href={`/shop/${product.slug}`}
              className="no-underline transition-colors hover:text-primary"
            >
              {product.name}
            </Link>
          </h3>
          {product.subtitle ? (
            <p className="m-0 text-body-sm text-ink-muted line-clamp-2">
              {product.subtitle}
            </p>
          ) : (
            product.concerns?.length > 0 && (
              <p className="m-0 text-body-sm text-ink-muted">
                {product.concerns
                  .slice(0, 2)
                  .map((c) => CONCERN_LABELS[c] ?? c)
                  .join(" · ")}
              </p>
            )
          )}
        </div>

        <div className="space-y-3 border-t border-hairline pt-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            {displayPrice ? (
              <div className="flex items-baseline gap-2">
                <p className="m-0 text-base font-bold text-ink">
                  {displayPrice}
                </p>
                {product.compareAtPrice &&
                  product.compareAtPrice > product.price && (
                    <span className="text-caption text-ink-muted line-through">
                      {formatPrice(product.compareAtPrice)}
                    </span>
                  )}
              </div>
            ) : (
              <span className="text-caption text-ink-muted">Price pending</span>
            )}
            {sizesLabel && (
              <span className="text-caption text-ink-muted">{sizesLabel}</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={isOutOfStock}
              aria-live="polite"
              className="ui-button flex-1 px-3 py-2 text-caption"
              data-variant="primary"
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Added to Bag</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>{isOutOfStock ? "Out of Stock" : "Add to Bag"}</span>
                </>
              )}
            </button>
            <Link
              href={`/shop/${product.slug}`}
              className="ui-button px-3 py-2 text-caption"
              data-variant="secondary"
            >
              View Details
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
