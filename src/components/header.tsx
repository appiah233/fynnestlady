"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  Search,
  ShoppingCart,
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
    <header className="sticky top-0 z-40 w-full">
      {/* Exact 40px Top Utility Bar */}
      <div className="h-10 bg-[#222222] text-[12px] text-white/80">
        <div className="container-page flex h-full items-center justify-between gap-4">
          <p className="m-0 flex items-center gap-2 truncate font-medium text-white/90">
            <span>Fynnestlady Home</span>
            <span className="text-white/35" aria-hidden="true">
              |
            </span>
            <span className="font-normal text-white/75">Skincare Care</span>
          </p>

          <p className="m-0 hidden text-white/75 md:block">
            Nationwide delivery across Ghana &bull; Verified skincare
            formulations
          </p>

          <div className="flex shrink-0 items-center gap-4">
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
              <ShieldCheck
                className="h-3.5 w-3.5 text-[#d9b061]"
                aria-hidden="true"
              />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Exact 80px Jet-Black Main Navbar */}
      <div className="h-20 bg-[#000000] text-white">
        <div className="container-page flex h-full items-center justify-between gap-2 sm:gap-4">
          {/* Left: Brand emblem pill + Outfit wordmark */}
          <Link
            href="/"
            aria-label="Fynnestlady Skincare home"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 no-underline hover:text-white sm:gap-2.5"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 sm:h-10 sm:w-10">
              <Logo width={36} height={36} />
            </span>
            <span className="text-[17px] font-semibold tracking-tight text-white sm:text-[22px]">
              Fynnestlady
            </span>
          </Link>

          {/* Center: Clean white category navigation (desktop) */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-6 lg:flex xl:gap-7"
          >
            {NAV_LINKS.map((link) => {
              const active = isActivePath(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "inline-flex min-h-11 items-center text-[14px] font-medium no-underline transition-colors",
                    active
                      ? "text-white underline decoration-2 underline-offset-8"
                      : "text-white hover:text-white/75",
                  ].join(" ")}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Crisp outline icons */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
            <Link
              href="/shop#catalog-search"
              aria-label="Search skincare products"
              className="hidden h-11 w-11 items-center justify-center rounded-full text-white no-underline transition-colors hover:text-white/75 sm:inline-flex"
            >
              <Search className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            </Link>

            <Link
              href="/cart"
              aria-current={pathname === "/cart" ? "page" : undefined}
              aria-label={`Cart (${itemCount} ${itemCount === 1 ? "item" : "items"})`}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-white no-underline transition-colors hover:text-white/75"
            >
              <ShoppingCart
                className="h-5 w-5 stroke-[1.75]"
                aria-hidden="true"
              />
              {itemCount > 0 && (
                <span
                  className="absolute top-1.5 right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white"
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
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white no-underline transition-colors hover:text-white/75"
                  >
                    <User className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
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
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white no-underline transition-colors hover:text-white/75"
              >
                <User className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={
                mobileOpen ? "Close navigation menu" : "Open navigation menu"
              }
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:text-white/75 lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile collapsible drawer */}
        {mobileOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="border-t border-white/10 bg-[#111111] lg:hidden"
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
                      "flex min-h-11 items-center px-2 text-[14px] font-medium no-underline transition-colors",
                      active
                        ? "text-white underline underline-offset-4"
                        : "text-white/85 hover:text-white",
                    ].join(" ")}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 items-center gap-2 px-2 text-[14px] font-medium text-[#d9b061] no-underline transition-colors hover:text-white"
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
