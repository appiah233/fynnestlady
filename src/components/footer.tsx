import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export function Footer() {
  return (
    <footer className="bg-[#0d0c0c] text-white">
      {/* Top CTA band */}
      <div className="border-b border-white/10 py-10">
        <div className="container-page flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <h2 className="font-display m-0 text-subheading text-white">
              Stay connected with Fynnestlady
            </h2>
            <p className="m-0 text-body-sm text-white/75">
              Questions about your routine, product ingredients, or nationwide
              Ghana delivery? Our skincare team is here to help.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white no-underline transition-colors hover:bg-primary-hover hover:text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Send Us a Message</span>
            </Link>
            <Link
              href="/shop"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-2.5 text-sm font-bold text-white no-underline transition-colors hover:border-white hover:bg-white/10 hover:text-white"
            >
              <span>Browse Skincare</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Middle 4-column directory */}
      <div className="container-page py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <h3 className="m-0 text-caption font-bold uppercase tracking-wider text-white">
              Shop
            </h3>
            <ul className="m-0 list-none space-y-2.5 p-0 text-body-sm">
              <li>
                <Link
                  href="/shop"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Body+Care"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Body Care
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Moisturisers"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Moisturisers
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Cleansers"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Cleansers
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Treatments"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Treatments
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="m-0 text-caption font-bold uppercase tracking-wider text-white">
              Skin Concerns
            </h3>
            <ul className="m-0 list-none space-y-2.5 p-0 text-body-sm">
              <li>
                <Link
                  href="/shop?concern=acne-breakouts"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Acne &amp; Breakouts
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?concern=dark-spots"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Dark Spots
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?concern=uneven-tone"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Uneven Skin Tone
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?concern=radiance"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Complexion &amp; Radiance
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?concern=everyday"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Everyday Care
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="m-0 text-caption font-bold uppercase tracking-wider text-white">
              Customer Care
            </h3>
            <ul className="m-0 list-none space-y-2.5 p-0 text-body-sm">
              <li>
                <Link
                  href="/contact"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Message Us / Skincare Advice
                </Link>
              </li>
              <li>
                <Link
                  href="/contact?topic=order-support"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Order Support
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  About Fynnestlady
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Your Cart
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="m-0 text-caption font-bold uppercase tracking-wider text-white">
              Store Management
            </h3>
            <ul className="m-0 list-none space-y-2.5 p-0 text-body-sm">
              <li>
                <Link
                  href="/admin"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Admin Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/sign-in"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  href="/sign-up"
                  className="text-white/75 no-underline transition-colors hover:text-white"
                >
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom centered logo & copyright */}
      <div className="border-t border-white/10 py-8">
        <div className="container-page flex flex-col items-center gap-3 text-center">
          <Link
            href="/"
            aria-label="Fynnestlady Skincare home"
            className="inline-flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-sm"
          >
            <Logo width={44} height={44} />
          </Link>
          <p className="m-0 text-caption text-white/70">
            &copy; {new Date().getFullYear()} Fynnestlady Skincare. You&rsquo;re
            the Fynnest&hellip;Be it.
          </p>
        </div>
      </div>
    </footer>
  );
}
