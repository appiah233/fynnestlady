import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface-muted)] py-12 sm:py-16">
      <div className="container-page space-y-10">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link
              href="/"
              className="inline-flex items-center gap-3 no-underline"
            >
              <Logo width={52} height={52} />
              <div className="flex flex-col leading-tight">
                <span className="font-display text-subheading text-ink">
                  Fynnestlady
                </span>
                <span className="text-caption text-ink-muted">
                  Skincare Boutique
                </span>
              </div>
            </Link>
            <p className="m-0 max-w-[24rem] text-body-sm text-ink-muted">
              Your Skin. Your Needs. Your Fynnest Glow. 12 Years of Experience.
              A Personal Approach to Your Skin, delivered nationwide across
              Ghana.
            </p>
          </div>

          <div className="space-y-3">
            <h2 className="m-0 text-utility font-bold uppercase tracking-wider text-ink">
              Shop
            </h2>
            <ul className="m-0 list-none space-y-2 p-0 text-body-sm">
              <li>
                <Link href="/shop" className="ui-link">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/shop?view=concern" className="ui-link">
                  Shop by Concern
                </Link>
              </li>
              <li>
                <Link href="/shop?concern=acne-breakouts" className="ui-link">
                  Acne &amp; Breakouts
                </Link>
              </li>
              <li>
                <Link href="/shop?concern=dark-spots" className="ui-link">
                  Dark Spots &amp; Tone
                </Link>
              </li>
              <li>
                <Link href="/cart" className="ui-link">
                  Your Cart
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="m-0 text-utility font-bold uppercase tracking-wider text-ink">
              Customer Care
            </h2>
            <ul className="m-0 list-none space-y-2 p-0 text-body-sm">
              <li>
                <Link href="/contact" className="ui-link">
                  Message Us / Skincare Advice
                </Link>
              </li>
              <li>
                <Link href="/contact?topic=product-inquiry" className="ui-link">
                  Product Inquiries
                </Link>
              </li>
              <li>
                <Link href="/contact?topic=order-support" className="ui-link">
                  Order Support
                </Link>
              </li>
              <li>
                <Link href="/contact?topic=skincare-routine" className="ui-link">
                  Routine Guidance
                </Link>
              </li>
              <li>
                <Link href="/about" className="ui-link">
                  About Fynnestlady
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="m-0 text-utility font-bold uppercase tracking-wider text-ink">
              Account &amp; Store
            </h2>
            <ul className="m-0 list-none space-y-2 p-0 text-body-sm">
              <li>
                <Link href="/sign-in" className="ui-link">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/sign-up" className="ui-link">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/admin" className="ui-link">
                  Store Management
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-hairline pt-6 text-caption text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0">
            &copy; {new Date().getFullYear()} Fynnestlady Skincare. Be the
            Fynnest. Feel the Fynnest Effect.
          </p>
          <p className="m-0">You&rsquo;re the Fynnest&hellip;Be it.</p>
        </div>
      </div>
    </footer>
  );
}
