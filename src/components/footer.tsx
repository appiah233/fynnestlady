import Image from "next/image";
import { protectedPhotoSrc } from "@/lib/data/catalogue-images";
import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export function Footer() {
  return (
    <footer className="bg-[#000000] text-white">
      {/* Top Hero Footer Band with High-Resolution Botanical Texture */}
      <div className="relative overflow-hidden border-b border-white/10 py-16 text-center sm:py-20">
        <Image
          src={protectedPhotoSrc("/images/footer-banner-luxury.jpg")}
          alt=""
          fill
          quality={90}
          sizes="100vw"
          aria-hidden="true"
          className="object-cover object-center opacity-75"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/45 to-black/85"
        />
        <div className="container-page relative z-10">
          <p className="m-0 mb-2 text-[12px] font-medium uppercase tracking-[0.16em] text-[#d9b061]">
            Fynnestlady Skincare Studio
          </p>
          <h2 className="m-0 text-[26px] font-semibold tracking-[-0.02em] text-white sm:text-[34px]">
            Stay connected with Fynnestlady
          </h2>
          <p className="mx-auto m-0 mt-2 max-w-[34rem] text-[14px] font-light text-white/80 sm:text-[15px]">
            Get skincare guidance, product restocks, and personal support in
            Ghana &amp; worldwide
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/contact"
              className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-white px-7 text-[14px] font-medium !text-[#111111] no-underline shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#7c184a] hover:!text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Send Us a Message</span>
            </Link>
            <Link
              href="/shop"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/25 bg-white/10 px-7 text-[14px] font-medium !text-white no-underline backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white/20 hover:!text-white"
            >
              <span>Shop Skincare</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center text-[13px] font-medium text-white/80 underline underline-offset-4 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Privacy Policy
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
