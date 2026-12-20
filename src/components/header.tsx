"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  Search,
  ShoppingBag,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { Show, UserButton } from "@clerk/nextjs";
import { Logo } from "@/components/ui/logo";
import { useCart } from "@/components/cart-provider";
import { isClerkConfigured } from "@/lib/env";

const NAV_LINKS = [
  { label: "All Products", href: "/shop" },
  { label: "Body Care", href: "/shop?category=Body+Care" },
  { label: "Moisturisers", href: "/shop?category=Moisturisers" },
  { label: "Cleansers", href: "/shop?category=Cleansers" },
  { label: "Treatments", href: "/shop?category=Treatments" },
  { label: "Our Approach", href: "/about" },
  { label: "Contact", href: "/contact" },
] as const;

export function Header() {
  const pathname = usePathname();
  const { itemCount } = useCart();
  const clerkReady = isClerkConfigured();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActivePath = (href: string) => {
    if (href.includes("?")) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 w-full shadow-sm">
      {/* Top utility bar */}
      <div className="border-b border-white/10 bg-[#1f1d1c] text-xs text-white/80">
        <div className="container-page flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
          <p className="m-0 font-semibold tracking-wide text-white/90">
            Fynnestlady Skincare{" "}
            <span className="text-white/40" aria-hidden="true">
              |
            </span>{" "}
            <span className="font-normal text-white/75">
              12 Years of Experience
            </span>
          </p>

          <p className="m-0 hidden text-white/75 md:block">
            Nationwide delivery across Ghana &bull; Verified skincare
            formulations
          </p>

          <div className="flex items-center gap-4">
            <Link
              href="/contact"
              className="text-white/80 no-underline transition-colors hover:text-white"
            >
              Contact
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-white/80 no-underline transition-colors hover:text-white"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#d9b061]" aria-hidden="true" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main dark navbar */}
      <div className="border-b border-white/10 bg-[#0d0c0c] text-white">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          {/* Left: Brand emblem + wordmark */}
          <Link
            href="/"
            aria-label="Fynnestlady Skincare home"
            className="inline-flex min-h-11 shrink-0 items-center gap-2.5 no-underline hover:text-white"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 shadow-sm">
              <Logo width={40} height={40} />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
              Fynnestlady
            </span>
          </Link>

          {/* Center: Horizontal category navigation (desktop) */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_LINKS.map((link) => {
              const active = isActivePath(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "inline-flex min-h-11 items-center rounded-md px-3 text-[0.82rem] font-semibold no-underline transition-colors",
                    active
                      ? "bg-white/12 text-white"
                      : "text-white/80 hover:bg-white/8 hover:text-white",
                  ].join(" ")}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Search, Cart, Account, Mobile Menu */}
          <div className="flex items-center gap-1 sm:gap-1.5">
            <Link
              href="/shop#catalog-search"
              aria-label="Search skincare products"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white/85 no-underline transition-colors hover:bg-white/10 hover:text-white"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </Link>

            <Link
              href="/cart"
              aria-current={pathname === "/cart" ? "page" : undefined}
              aria-label={`Cart (${itemCount} ${itemCount === 1 ? "item" : "items"})`}
              className="relative inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-2.5 text-white/85 no-underline transition-colors hover:bg-white/10 hover:text-white"
            >
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              {itemCount > 0 && (
                <span
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[0.7rem] font-bold text-white"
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
                    href="/sign-in"
                    aria-label="Sign in"
                    className="inline-flex h-11 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-white/85 no-underline transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <User className="h-5 w-5" aria-hidden="true" />
                    <span className="hidden sm:inline">Sign In</span>
                  </Link>
                </Show>
                <Show when="signed-in">
                  <span className="inline-flex min-h-11 items-center px-1.5">
                    <UserButton />
                  </span>
                </Show>
              </>
            ) : (
              <Link
                href="/sign-in"
                aria-label="Sign in"
                className="inline-flex h-11 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-white/85 no-underline transition-colors hover:bg-white/10 hover:text-white"
              >
                <User className="h-5 w-5" aria-hidden="true" />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile collapsible drawer */}
        {mobileOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="border-t border-white/10 bg-[#141312] lg:hidden"
          >
            <div className="container-page flex flex-col py-3">
              {NAV_LINKS.map((link) => {
                const active = isActivePath(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "flex min-h-11 items-center rounded-md px-3 text-sm font-semibold no-underline transition-colors",
                      active
                        ? "bg-white/12 text-white"
                        : "text-white/85 hover:bg-white/8 hover:text-white",
                    ].join(" ")}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-[#e6c37d] no-underline transition-colors hover:bg-white/8 hover:text-white"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Store Admin</span>
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
