import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export function Footer() {
  return (
    <footer className="bg-[#000000] text-white">
      {/* Top centered band */}
      <div className="border-b border-white/10 py-12 text-center">
        <div className="container-page">
          <h2 className="m-0 text-[24px] font-semibold tracking-tight text-white sm:text-[28px]">
            Stay connected with Fynnestlady
          </h2>
          <p className="m-0 mt-1 text-[14px] text-white/70">
            Get skincare guidance, product restocks, and personal support across
            Ghana
          </p>

          <div className="mx-auto mt-6 flex max-w-[440px] items-stretch gap-1 overflow-hidden rounded-[6px] bg-white p-1">
            <Link
              href="/contact"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-[4px] bg-[#111111] px-4 text-[13px] font-medium !text-white no-underline transition-colors hover:bg-[#7c184a] hover:!text-white"
            >
              Send Us a Message
            </Link>
            <Link
              href="/shop"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-[4px] bg-white px-4 text-[13px] font-medium !text-[#111111] no-underline transition-colors hover:bg-[#f3f4f6] hover:!text-[#111111]"
            >
              Shop Skincare
            </Link>
          </div>
        </div>
      </div>

      {/* Middle 4-column directory */}
      <div className="container-page py-12">
        <div className="grid gap-8 text-[13px] text-white/70 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <h3 className="m-0 text-[14px] font-semibold text-white">
              Customer Service
            </h3>
            <ul className="m-0 list-none space-y-2.5 p-0">
              <li>
                <Link
                  href="/contact"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Contact Us / Skincare Advice
                </Link>
              </li>
              <li>
                <Link
                  href="/contact?topic=order-support"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Order Support
                </Link>
              </li>
              <li>
                <Link
                  href="/contact?topic=product-inquiry"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Product Inquiries
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Your Shopping Bag
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="m-0 text-[14px] font-semibold text-white">
              About Fynnestlady
            </h3>
            <ul className="m-0 list-none space-y-2.5 p-0">
              <li>
                <Link
                  href="/about"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Our Approach
                </Link>
              </li>
              <li>
                <Link
                  href="/contact?topic=skincare-routine"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Personal Routine Guidance
                </Link>
              </li>
              <li>
                <Link
                  href="/contact?topic=wholesale"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Wholesale &amp; Stockists
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="m-0 text-[14px] font-semibold text-white">
              Shop Skincare
            </h3>
            <ul className="m-0 list-none space-y-2.5 p-0">
              <li>
                <Link
                  href="/shop"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Body+Care"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Body Care
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Moisturisers"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Moisturisers
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Cleansers"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Cleansers
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=Treatments"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Treatments
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="m-0 text-[14px] font-semibold text-white">
              Store Management
            </h3>
            <ul className="m-0 list-none space-y-2.5 p-0">
              <li>
                <Link
                  href="/admin"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Admin Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/sign-in"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Sign In
                </Link>
              </li>
              <li>
                <Link
                  href="/sign-up"
                  className="text-white/70 no-underline transition-colors hover:text-white"
                >
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom centered bar */}
      <div className="border-t border-white/10 py-8 text-center">
        <div className="container-page flex flex-col items-center gap-3">
          <Link
            href="/"
            aria-label="Fynnestlady Skincare home"
            className="inline-flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-white p-1"
          >
            <Logo width={44} height={44} />
          </Link>
          <p className="m-0 text-[12px] text-white/65">
            &copy; {new Date().getFullYear()} Fynnestlady Skincare. You&rsquo;re
            the Fynnest&hellip;Be it.
          </p>
        </div>
      </div>
    </footer>
  );
}
