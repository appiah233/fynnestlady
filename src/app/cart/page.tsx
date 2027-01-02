"use client";

import { useState } from "react";
import Image from "next/image";
import { protectedPhotoSrc } from "@/lib/data/catalogue-images";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Globe,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/lib/data/products";

export default function CartPage() {
  const { items, total, itemCount } = useCart();

  return (
    <div className="bg-white">
      {/* Compact Breadcrumb */}
      <div className="border-b border-[#eeeeee] bg-white">
        <div className="container-page py-3.5">
          <nav
            className="flex items-center gap-1.5 text-[13px] text-[#666666]"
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
            <span className="font-medium text-[#111111]">Shopping Cart</span>
          </nav>
        </div>
      </div>

      {itemCount === 0 ? (
        <section className="py-20 sm:py-28">
          <div className="container-page">
            <div className="mx-auto flex max-w-[34rem] flex-col items-center space-y-5 rounded-[14px] border border-dashed border-[#dddddd] bg-[#fafafa] px-6 py-14 text-center">
              <span
                className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#111111] shadow-xs"
                aria-hidden="true"
              >
                <ShoppingBag className="h-6 w-6 stroke-[1.6]" />
              </span>
              <div className="space-y-2">
                <h1 className="m-0 text-[24px] font-semibold tracking-[-0.02em] text-[#111111]">
                  Your cart is empty
                </h1>
                <p className="m-0 text-[14px] leading-relaxed text-[#666666]">
                  No items yet. Explore our verified Fynnestlady skincare
                  collection and add products to your bag.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/shop"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#111111] px-7 text-[14px] font-medium text-white no-underline transition-colors hover:bg-[#7c184a] hover:text-white"
                >
                  <span>Shop Skincare</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/contact?topic=skincare-routine"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#111111] bg-white px-6 text-[14px] font-medium text-[#111111] no-underline transition-colors hover:bg-[#f5f5f5]"
                >
                  <span>Need Skincare Advice?</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="py-10 sm:py-14">
          <div className="container-page">
            <div className="mx-auto max-w-[1360px]">
              <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#eeeeee] pb-5 sm:flex-row sm:items-end">
                <div className="space-y-1">
                  <h1 className="m-0 text-[28px] font-semibold tracking-[-0.02em] text-[#111111] sm:text-[32px]">
                    Shopping Cart
                  </h1>
                  <p className="m-0 text-[14px] text-[#666666]">
                    {itemCount} {itemCount === 1 ? "item" : "items"} in your bag
                  </p>
                </div>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111111] no-underline transition-colors hover:text-[#7c184a]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Continue shopping</span>
                </Link>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-8 lg:grid-cols-12">
                <div className="min-w-0 space-y-4 lg:col-span-8">
                  {items.map((item) => {
                    const variant = item.product.variants.find(
                      (v) => v.id === item.variantId,
                    );
                    const unitPrice = variant?.price ?? item.product.price;
                    const lineTotal = unitPrice * item.quantity;
                    return (
                      <CartItem
                        key={`${item.product.id}-${item.variantId}`}
                        item={item}
                        variant={variant}
                        unitPrice={unitPrice}
                        lineTotal={lineTotal}
                      />
                    );
                  })}
                </div>

                <div className="min-w-0 lg:col-span-4">
                  <CartTotals total={total} itemCount={itemCount} />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function CartItem({
  item,
  variant,
  unitPrice,
  lineTotal,
}: {
  item: { product: Product; variantId: string; quantity: number };
  variant: { size: string; price: number; stock: number } | undefined;
  unitPrice: number;
  lineTotal: number;
}) {
  const { updateQuantity, removeItem } = useCart();

  const handleChange = (next: number) => {
    if (next < 1) return;
    updateQuantity(item.product.id, item.variantId, next);
  };

  return (
    <div className="flex flex-col gap-4 rounded-[12px] border border-[#eeeeee] bg-white p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="flex flex-1 items-center gap-4 min-w-0">
        <Link
          href={`/shop/${item.product.slug}`}
          className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[10px] border border-[#eeeeee] bg-[#f3f4f6]"
        >
          <Image
            src={protectedPhotoSrc(item.product.image)}
            alt={item.product.name}
            fill
            className="object-cover object-center"
            sizes="96px"
          />
        </Link>
        <div className="min-w-0 flex-1 space-y-1.5">
          <Link
            href={`/shop/${item.product.slug}`}
            prefetch
            className="block truncate text-[16px] font-medium text-[#111111] no-underline hover:text-[#7c184a]"
          >
            {item.product.name}
          </Link>
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#666666]">
            {variant && (
              <span className="rounded-[4px] bg-[#f5f5f5] px-2 py-0.5 font-medium text-[#333333]">
                {variant.size}
              </span>
            )}
            <span>{formatPrice(unitPrice)} each</span>
          </div>
          <button
            type="button"
            onClick={() => removeItem(item.product.id, item.variantId)}
            aria-label={`Remove ${item.product.name}`}
            className="inline-flex items-center gap-1 pt-1 text-[12px] font-medium text-[#888888] transition-colors hover:text-[#a12535]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Remove</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#eeeeee] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <div className="inline-flex h-10 items-center rounded-[6px] bg-[#f5f5f5] px-1">
          <button
            type="button"
            onClick={() => handleChange(item.quantity - 1)}
            disabled={item.quantity <= 1}
            aria-label="Decrease quantity"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#111111] transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="min-w-[2.25rem] text-center text-[14px] font-medium text-[#111111]">
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => handleChange(item.quantity + 1)}
            aria-label="Increase quantity"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#111111] transition-colors hover:bg-black/5"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <span className="text-[18px] font-semibold text-[#111111]">
          {formatPrice(lineTotal)}
        </span>
      </div>
    </div>
  );
}

type AppliedDiscount = {
  code: string;
  discountMinor: number;
  label?: string;
};

function CartTotals({ total, itemCount }: { total: number; itemCount: number }) {
  const [promoInput, setPromoInput] = useState("");
  const [applying, setApplying] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [appliedDiscount, setAppliedDiscount] =
    useState<AppliedDiscount | null>(null);

  const discountMinor = appliedDiscount
    ? Math.min(appliedDiscount.discountMinor, total)
    : 0;
  const finalTotal = Math.max(0, total - discountMinor);

  const handleApplyPromo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = promoInput.trim().toUpperCase();
    if (!trimmed) {
      setPromoError("Please enter a promo or discount code.");
      return;
    }

    setApplying(true);
    setPromoError(null);
    try {
      const response = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed, subtotalMinor: total }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data?.valid === false) {
        setAppliedDiscount(null);
        setPromoError(
          typeof data?.error === "string"
            ? data.error
            : typeof data?.message === "string"
              ? data.message
              : "This discount code is invalid, expired, or does not meet the minimum order.",
        );
        return;
      }

      const computedDiscount =
        typeof data?.discountMinor === "number"
          ? data.discountMinor
          : typeof data?.discount?.discountMinor === "number"
            ? data.discount.discountMinor
            : 0;

      setAppliedDiscount({
        code: typeof data?.code === "string" ? data.code : trimmed,
        discountMinor: computedDiscount,
        label: typeof data?.label === "string" ? data.label : undefined,
      });
      setPromoInput("");
    } catch {
      setPromoError("Could not validate promo code right now. Please try again.");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="min-w-0 space-y-5 rounded-[12px] border border-[#eeeeee] bg-[#fafafa] p-4 min-[375px]:p-6 sm:p-7">
      <h2 className="m-0 text-[18px] font-semibold text-[#111111]">
        Order Summary
      </h2>

      {/* Promo / Discount Code */}
      <div className="space-y-2 border-b border-[#eeeeee] pb-5">
        <label
          htmlFor="cart-promo-input"
          className="flex items-center gap-1.5 text-[13px] font-medium text-[#111111]"
        >
          <Tag className="h-3.5 w-3.5 text-[#7c184a]" aria-hidden="true" />
          <span>Promo / Discount Code</span>
        </label>

        {appliedDiscount ? (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-full border border-[#d6e9dc] bg-[#ecfdf3] px-3.5 py-2 text-[13px] font-medium text-[#1f6b43]"
          >
            <span className="truncate">
              {appliedDiscount.code} &middot; -{formatPrice(discountMinor)}
            </span>
            <button
              type="button"
              onClick={() => {
                setAppliedDiscount(null);
                setPromoError(null);
              }}
              aria-label={`Remove promo code ${appliedDiscount.code}`}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#1f6b43] transition-colors hover:bg-[#1f6b43]/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleApplyPromo} className="flex items-center gap-2">
            <input
              id="cart-promo-input"
              type="text"
              value={promoInput}
              onChange={(e) => {
                setPromoInput(e.target.value);
                if (promoError) setPromoError(null);
              }}
              placeholder="Enter code (e.g. FYNNEST10)"
              aria-invalid={Boolean(promoError)}
              aria-describedby={promoError ? "cart-promo-error" : undefined}
              className="h-10 min-w-0 flex-1 rounded-full border border-[#dddddd] bg-white px-4 text-[13px] text-[#111111] uppercase placeholder:normal-case placeholder:text-[#999999] focus:border-[#111111] focus:outline-none"
            />
            <button
              type="submit"
              disabled={applying}
              aria-busy={applying || undefined}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#111111] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[#7c184a] disabled:opacity-50"
            >
              {applying ? "Applying…" : "Apply"}
            </button>
          </form>
        )}

        {promoError && (
          <p
            id="cart-promo-error"
            role="alert"
            className="m-0 text-[12px] font-medium text-[#a12535]"
          >
            {promoError}
          </p>
        )}
      </div>

      <div className="space-y-3 border-b border-[#eeeeee] pb-5 text-[14px]">
        <div className="flex justify-between">
          <span className="text-[#666666]">
            Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
          </span>
          <span className="font-medium text-[#111111]">
            {formatPrice(total)}
          </span>
        </div>
        {appliedDiscount && discountMinor > 0 && (
          <div className="flex justify-between text-[#1f6b43]">
            <span>Discount ({appliedDiscount.code})</span>
            <span className="font-medium">-{formatPrice(discountMinor)}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-[#666666]">Delivery</span>
          <span className="font-medium text-[#111111]">
            Calculated at checkout
          </span>
        </div>
      </div>

      <div className="flex items-baseline justify-between">
        <span className="text-[16px] font-semibold text-[#111111]">Total</span>
        <span className="text-[24px] font-semibold tracking-[-0.02em] text-[#111111]">
          {formatPrice(finalTotal)}
        </span>
      </div>

      <button
        type="button"
        disabled={itemCount === 0}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#111111] px-6 text-[15px] font-medium text-white transition-colors hover:bg-[#7c184a] disabled:cursor-not-allowed disabled:opacity-45"
      >
        Proceed to Checkout
      </button>

      <p className="m-0 text-center text-[12px] text-[#666666]">
        Checkout entry point &mdash; Paystack payment integration is next.
      </p>

      <div className="grid grid-cols-1 gap-2 border-t min-[375px]:grid-cols-2 border-[#eeeeee] pt-4 text-[12px] text-[#666666]">
        <div className="flex items-center gap-1.5">
          <Globe className="h-4 w-4 shrink-0 text-[#111111]" aria-hidden="true" />
          <span>Ghana &amp; Worldwide</span>
        </div>
        <div className="flex items-center gap-1.5">
          <ShieldCheck
            className="h-4 w-4 shrink-0 text-[#111111]"
            aria-hidden="true"
          />
          <span>Verified Formulas</span>
        </div>
      </div>

      <div className="border-t border-[#eeeeee] pt-4 text-center">
        <Link
          href="/contact?topic=order-support"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#7c184a] no-underline hover:underline"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>Need help with your order? Message us</span>
        </Link>
      </div>
    </div>
  );
}
