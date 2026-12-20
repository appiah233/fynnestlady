"use client";

import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, Trash2, ChevronLeft, ArrowRight, MessageCircle } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/status";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/lib/data/products";

export default function CartPage() {
  const { items, total, itemCount } = useCart();

  if (itemCount === 0) {
    return (
      <div className="py-20 sm:py-24">
        <div className="container-page">
          <EmptyState title="Your cart is empty">
            <p className="mx-auto max-w-[32rem] text-body text-ink-muted">
              No items yet. Explore the collection and add products to your
              cart.
            </p>
            <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/shop"
                className="inline-flex min-w-[14rem] items-center justify-center gap-2 rounded-sm bg-primary px-6 py-4 text-utility font-bold uppercase tracking-wider text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Shop Skincare <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact?topic=skincare-routine"
                className="ui-button"
                data-variant="secondary"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Ask for Routine Advice
              </Link>
            </div>
          </EmptyState>
        </div>
      </div>
    );
  }

  return (
    <div className="py-12 sm:py-16 lg:py-20">
      <div className="container-page">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <h1 className="font-display text-heading m-0">Your Cart</h1>
            <p className="m-0 text-body-sm text-ink-muted">
              {itemCount} item{itemCount !== 1 ? "s" : ""} in your cart
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-utility font-bold transition-colors hover:text-primary"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Continue
            shopping
          </Link>
        </div>

        <div className="gap-12 lg:grid lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            {items.map((item) => {
              const variant = item.product.variants.find(
                (v) => v.id === item.variantId
              );
              const unitPrice = variant?.price ?? item.product.price;
              const lineTotal = unitPrice * item.quantity;
              return (
                <CartItemRow
                  key={`${item.product.id}-${item.variantId}`}
                  item={item}
                  variant={variant}
                  unitPrice={unitPrice}
                  lineTotal={lineTotal}
                />
              );
            })}
          </div>

          <div className="mt-8 lg:col-span-4 lg:mt-0">
            <CartTotals total={total} itemCount={itemCount} />
          </div>
        </div>
      </div>
    </div>
  );
}

function CartItemRow({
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
    <div className="flex items-center gap-4 rounded-[var(--radius-md)] border border-hairline bg-surface-panel p-4 shadow-sm sm:p-6">
      <div className="relative h-24 w-20 flex-shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-hairline bg-surface-muted">
        <Image
          src={item.product.image}
          alt={item.product.name}
          fill
          className="object-cover object-center"
          sizes="80px"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <Link
            href={`/shop/${item.product.slug}`}
            prefetch
            className="ui-link text-subheading line-clamp-1"
          >
            {item.product.name}
          </Link>
          {variant && (
            <span className="rounded-sm border border-hairline px-1.5 py-0.5 text-caption text-ink-muted">
              {variant.size}
            </span>
          )}
        </div>
        <p className="m-0 text-caption text-ink-muted">
          {formatPrice(unitPrice)} each
        </p>
      </div>
      <div className="flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleChange(item.quantity - 1)}
            disabled={item.quantity <= 1}
            aria-label={`Decrease quantity of ${item.product.name}`}
            className="flex h-11 w-11 items-center justify-center rounded-sm border border-hairline text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span
            className="min-w-[2rem] text-center text-utility font-bold"
            aria-live="polite"
          >
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => handleChange(item.quantity + 1)}
            aria-label={`Increase quantity of ${item.product.name}`}
            className="flex h-11 w-11 items-center justify-center rounded-sm border border-hairline text-ink transition-colors hover:bg-surface-muted"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-baseline gap-1">
          <span className="font-display text-heading">
            {formatPrice(lineTotal)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => removeItem(item.product.id, item.variantId)}
          aria-label={`Remove ${item.product.name} from cart`}
          className="mt-1 inline-flex min-h-9 items-center gap-1.5 text-caption font-bold text-danger hover:underline"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Remove</span>
        </button>
      </div>
    </div>
  );
}

function CartTotals({ total, itemCount }: { total: number; itemCount: number }) {
  return (
    <div className="ui-card--panel p-6 shadow-sm sm:p-8">
      <h2 className="font-display text-subheading mb-6 mt-0">Order summary</h2>
      <div className="mb-8 space-y-4">
        <div className="flex justify-between text-body">
          <span className="text-ink-muted">
            Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
          </span>
          <span className="font-bold">{formatPrice(total)}</span>
        </div>
        <div className="flex justify-between text-body">
          <span className="text-ink-muted">Delivery</span>
          <span className="font-bold">Calculated at checkout</span>
        </div>
      </div>
      <div className="space-y-4 border-t border-hairline pt-6">
        <div className="flex justify-between text-heading font-bold text-ink">
          <span>Total</span>
          <span>{formatPrice(total)}</span>
        </div>
        <Button
          variant="primary"
          className="mt-2 w-full"
          disabled={itemCount === 0}
        >
          Proceed to Checkout
        </Button>
        <p className="m-0 text-center text-caption text-ink-muted">
          Checkout entry point &mdash; Paystack payment integration is next.
        </p>
        <div className="border-t border-hairline pt-4 text-center">
          <Link
            href="/contact?topic=order-support"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 text-body-sm font-bold text-primary underline underline-offset-4 hover:text-primary-hover"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Need help with your order? Message us</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
