"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, User, ShieldCheck } from "lucide-react";
import { Show, UserButton } from "@clerk/nextjs";
import { Logo } from "@/components/ui/logo";
import { useCart } from "@/components/cart-provider";
import { isClerkConfigured } from "@/lib/env";

export function Header() {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const clerkReady = isClerkConfigured();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/shop") return pathname === "/shop" || pathname.startsWith("/shop/");
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="site-header sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
      <div className="site-announcement">
        Nationwide Ghana Delivery &bull; Verified Skincare Formulations &bull; 12 Years Experience
      </div>
      <div className="container-page flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <Link
          className="inline-flex min-h-11 items-center gap-3 no-underline"
          href="/"
          aria-label="Fynnestlady Skincare home"
        >
          <Logo width={52} height={52} />
          <div className="flex flex-col leading-tight">
            <span className="font-display text-xl text-ink">Fynnestlady</span>
            <span className="hidden text-[0.72rem] text-ink-muted sm:inline">
              You&rsquo;re the Fynnest&hellip;Be it.
            </span>
          </div>
        </Link>

        <nav aria-label="Main navigation" className="ui-nav-list items-center">
          <Link
            className="ui-nav-link"
            href="/"
            aria-current={isActive("/") ? "page" : undefined}
          >
            Home
          </Link>
          <Link
            className="ui-nav-link"
            href="/shop"
            aria-current={isActive("/shop") ? "page" : undefined}
          >
            Shop
          </Link>
          <Link className="ui-nav-link" href="/shop?view=concern">
            By Concern
          </Link>
          <Link
            className="ui-nav-link"
            href="/about"
            aria-current={isActive("/about") ? "page" : undefined}
          >
            About
          </Link>
          <Link
            className="ui-nav-link"
            href="/contact"
            aria-current={isActive("/contact") ? "page" : undefined}
          >
            Contact
          </Link>
          <Link
            className="ui-nav-link inline-flex items-center gap-1.5"
            href="/admin"
            aria-current={isActive("/admin") ? "page" : undefined}
          >
            <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>Admin</span>
          </Link>
          <Link
            className="ui-nav-link inline-flex items-center gap-1.5"
            href="/cart"
            aria-current={isActive("/cart") ? "page" : undefined}
            aria-label={`Cart (${itemCount} ${itemCount === 1 ? "item" : "items"})`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>Cart</span>
            {itemCount > 0 && (
              <span
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[0.7rem] font-bold text-primary-foreground"
                aria-live="polite"
              >
                {itemCount}
              </span>
            )}
          </Link>
          {clerkReady ? (
            <>
              <Show when="signed-out">
                <Link
                  className="ui-nav-link inline-flex items-center gap-1.5"
                  href="/sign-in"
                  aria-current={isActive("/sign-in") ? "page" : undefined}
                >
                  <User className="h-4 w-4" aria-hidden="true" />
                  <span>Sign In</span>
                </Link>
              </Show>
              <Show when="signed-in">
                <span className="inline-flex min-h-11 items-center px-1">
                  <UserButton />
                </span>
              </Show>
            </>
          ) : (
            <Link
              className="ui-nav-link inline-flex items-center gap-1.5"
              href="/sign-in"
              aria-current={isActive("/sign-in") ? "page" : undefined}
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span>Sign In</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
