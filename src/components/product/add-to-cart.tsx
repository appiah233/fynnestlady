"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Globe,
  MessageCircle,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { type Product } from "@/lib/data/products";
import { formatPrice } from "@/lib/utils";

export function AddToCart({ product }: { product: Product }) {
  const router = useRouter();
  const { addItem } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0]?.id ?? "",
  );
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ctaRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting);
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];
  const inStock =
    product.stockStatus !== "out-of-stock" && (selectedVariant?.stock ?? 0) > 0;
  const activePrice = selectedVariant?.price ?? product.price;
  const activeCompareAt =
    selectedVariant?.compareAtPrice ?? product.compareAtPrice;

  const handleAdd = () => {
    if (!selectedVariant || !inStock) return;
    addItem(product, selectedVariant.id, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  const handleBuyNow = () => {
    if (!selectedVariant || !inStock) return;
    addItem(product, selectedVariant.id, quantity);
    router.push("/cart");
  };

  const highlightItems = (
    product.benefits.length > 0
      ? product.benefits
      : [
          product.subtitle || "Verified Fynnestlady skincare formulation",
          product.delivery,
        ]
  ).slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Single Authoritative Price Row */}
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-[30px] font-semibold leading-none tracking-[-0.02em] text-[#111111] sm:text-[34px]">
          {formatPrice(activePrice)}
        </span>
        {activeCompareAt && activeCompareAt > activePrice && (
          <>
            <span className="text-[16px] font-normal text-[#999999] line-through">
              {formatPrice(activeCompareAt)}
            </span>
            <span className="rounded-full bg-[#f7eaf0] px-2.5 py-0.5 text-[12px] font-semibold text-[#7c184a]">
              -{Math.round(((activeCompareAt - activePrice) / activeCompareAt) * 100)}%
            </span>
          </>
        )}
        <span
          className={[
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium",
            inStock
              ? product.stockStatus === "low"
                ? "bg-[#fef7e6] text-[#9a5f14]"
                : "bg-[#ecfdf3] text-[#1f6b43]"
              : "bg-[#fef2f2] text-[#a12535]",
          ].join(" ")}
        >
          <span
            className={[
              "h-1.5 w-1.5 rounded-full",
              inStock
                ? product.stockStatus === "low"
                  ? "bg-[#d97706]"
                  : "bg-[#16a34a]"
                : "bg-[#dc2626]",
            ].join(" ")}
            aria-hidden="true"
          />
          {inStock
            ? product.stockStatus === "low"
              ? "Low Stock"
              : "In Stock"
            : "Out of Stock"}
        </span>
      </div>

      {/* Oraimo-Style Icon-Divided Key Highlights List */}
      <ul className="m-0 list-none divide-y divide-[#eeeeee] border-y border-[#eeeeee] p-0">
        {highlightItems.map((benefit, index) => (
          <li
            key={benefit}
            className="flex items-center gap-3.5 py-3.5 text-[15px] font-normal text-[#111111]"
          >
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white"
              aria-hidden="true"
            >
              {index === 0 ? (
                <Droplets className="h-4 w-4" />
              ) : index === 1 ? (
                <ShieldCheck className="h-4 w-4" />
              ) : (
                <Check className="h-4 w-4" />
              )}
            </span>
            <span className="leading-snug">{benefit}</span>
          </li>
        ))}
      </ul>

      {/* Size / Variant Selector */}
      {product.variants.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[14px]">
            <span className="font-medium text-[#111111]">Size</span>
            {selectedVariant && (
              <span className="text-[13px] text-[#666666]">
                SKU: {selectedVariant.sku}
              </span>
            )}
          </div>
          <div
            className="flex flex-wrap gap-2.5"
            role="group"
            aria-label="Available sizes"
          >
            {product.variants.map((v) => {
              const isSelected = v.id === selectedVariant?.id;
              const variantInStock =
                product.stockStatus !== "out-of-stock" && v.stock > 0;
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedVariantId(v.id)}
                  disabled={!variantInStock}
                  className={[
                    "min-h-11 rounded-[8px] border px-4 py-2 text-[14px] font-medium transition-all",
                    isSelected
                      ? "border-[#111111] bg-[#111111] text-white shadow-xs"
                      : variantInStock
                        ? "border-[#dddddd] bg-white text-[#111111] hover:border-[#111111]"
                        : "cursor-not-allowed border-[#eeeeee] bg-[#f9f9f9] text-[#aaaaaa] line-through",
                  ].join(" ")}
                >
                  {v.size}
                  {product.variants.length > 1
                    ? ` · ${formatPrice(v.price)}`
                    : ""}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Oraimo-Style Inline Qty Stepper */}
      <div className="flex items-center gap-5 pt-1">
        <span className="text-[15px] font-medium text-[#111111]">Qty</span>
        <div className="inline-flex h-11 items-center rounded-[6px] bg-[#f5f5f5] px-1">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={!inStock || quantity === 1}
            aria-label="Decrease quantity"
            className="inline-flex h-9 w-10 items-center justify-center rounded-[4px] text-[#111111] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <input
            type="number"
            min={1}
            max={99}
            aria-label="Quantity"
            value={quantity}
            onChange={(e) => {
              const parsed = parseInt(e.currentTarget.value, 10);
              setQuantity(
                Number.isFinite(parsed)
                  ? Math.min(99, Math.max(1, parsed))
                  : 1,
              );
            }}
            className="w-12 bg-transparent text-center text-[15px] font-medium text-[#111111] focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(99, q + 1))}
            disabled={!inStock}
            aria-label="Increase quantity"
            className="inline-flex h-9 w-10 items-center justify-center rounded-[4px] text-[#111111] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Oraimo-Style Dual Pill CTA Buttons (56px height matching Oraimo PDP) */}
      <div ref={ctaRef} className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleAdd}
          disabled={!inStock}
          className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full border border-[#000000] bg-white px-6 text-[16px] font-medium text-[#000000] transition-all duration-200 hover:bg-[#f5f5f5] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {added ? (
            <>
              <Check className="h-4 w-4 text-[#16a34a]" aria-hidden="true" />
              <span>Added to Cart</span>
            </>
          ) : (
            <>
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>Add to Cart</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleBuyNow}
          disabled={!inStock}
          className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#000000] px-6 text-[16px] font-medium text-white transition-all duration-200 hover:bg-[#7c184a] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span>Buy It Now &middot; {formatPrice(activePrice * quantity)}</span>
        </button>
      </div>

      {!inStock && (
        <p className="m-0 text-[13px] font-medium text-[#a12535]">
          This product is currently out of stock.{" "}
          <Link
            href={`/contact?topic=product-inquiry&product=${product.slug}`}
            className="underline hover:text-[#7c184a]"
          >
            Ask us about restock timing
          </Link>
          .
        </p>
      )}

      {/* Oraimo-Style 3-Column Trust Guarantee Box */}
      <div className="grid grid-cols-3 divide-x divide-[#eeeeee] rounded-[10px] border border-[#eeeeee] bg-white py-4 text-center">
        <div className="flex flex-col items-center gap-1.5 px-2">
          <ShieldCheck
            className="h-5 w-5 stroke-[1.6] text-[#111111]"
            aria-hidden="true"
          />
          <span className="text-[12px] font-normal text-[#666666]">
            Verified Formula
          </span>
        </div>
        <div className="flex flex-col items-center gap-1.5 px-2">
          <Globe
            className="h-5 w-5 stroke-[1.6] text-[#111111]"
            aria-hidden="true"
          />
          <span className="text-[12px] font-normal text-[#666666]">
            Ghana &amp; Worldwide
          </span>
        </div>
        <Link
          href={`/contact?topic=product-inquiry&product=${product.slug}`}
          className="flex flex-col items-center gap-1.5 px-2 no-underline transition-colors hover:text-[#7c184a]"
        >
          <MessageCircle
            className="h-5 w-5 stroke-[1.6] text-[#111111]"
            aria-hidden="true"
          />
          <span className="text-[12px] font-normal text-[#666666]">
            Skincare Support
          </span>
        </Link>
      </div>

      {/* Oraimo-Style Sticky Bottom Action Bar (appears when main CTAs scroll out of view) */}
      <div
        aria-hidden={!showStickyBar}
        className={[
          "fixed inset-x-0 bottom-0 z-30 border-t border-[#eeeeee] bg-white/95 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md transition-transform duration-200",
          showStickyBar
            ? "translate-y-0"
            : "pointer-events-none translate-y-full",
        ].join(" ")}
      >
        <div className="container-page flex items-center justify-between gap-4">
          <div className="hidden min-w-0 items-center gap-3 md:flex">
            <span className="truncate text-[14px] font-medium text-[#111111]">
              {product.name}
            </span>
            <span className="shrink-0 text-[16px] font-semibold text-[#111111]">
              {formatPrice(activePrice * quantity)}
            </span>
          </div>
          <div className="flex w-full items-center justify-center gap-3 md:w-auto">
            <button
              type="button"
              onClick={handleAdd}
              disabled={!inStock}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-[#111111] bg-white px-7 text-[14px] font-medium text-[#111111] transition-colors hover:bg-[#f5f5f5] disabled:opacity-45 md:min-w-[200px] md:flex-none"
            >
              {added ? "Added ✓" : "Add to Cart"}
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={!inStock}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#111111] px-7 text-[14px] font-medium text-white transition-colors hover:bg-[#7c184a] disabled:opacity-45 md:min-w-[200px] md:flex-none"
            >
              Buy It Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
