import Image from "next/image";
import { protectedPhotoSrc } from "@/lib/data/catalogue-images";
import Link from "next/link";
import { ArrowRight, Droplets, MessageCircle, ShieldCheck, Truck } from "lucide-react";

export function HeroSection() {
  return (
    <section
      aria-labelledby="home-hero-title"
      className="container-page pt-5 pb-4 sm:pt-8 sm:pb-6"
    >
      <div className="overflow-hidden rounded-[var(--radius-xl)] border border-hairline bg-[#f2e6db] shadow-sm">
        <div className="grid items-stretch lg:grid-cols-12">
          {/* Editorial campaign visual */}
          <div className="relative min-h-[20rem] sm:min-h-[26rem] lg:col-span-6 lg:min-h-[34rem]">
            <Image
              src={protectedPhotoSrc("/images/campaign-hero.png")}
              alt="Woman smiling with radiant, healthy-looking skin"
              fill
              priority
              sizes="(max-width: 1023px) 100vw, 50vw"
              className="object-cover object-[28%_center] lg:object-center"
            />
            {/* Brand emblem badge over editorial image */}
            <div className="absolute bottom-4 left-4 flex items-center gap-3 rounded-[var(--radius-md)] border border-hairline bg-[var(--surface)]/95 p-2.5 pr-4 shadow-md backdrop-blur-sm">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-hairline bg-white">
                <Image
                  src="/brand/fynnestlady-logo.jpeg"
                  alt="Fynnestlady Skincare official crest"
                  fill
                  sizes="48px"
                  className="object-contain p-0.5"
                />
              </div>
              <div className="leading-tight">
                <p className="m-0 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-primary">
                  Official Boutique
                </p>
                <p className="m-0 font-display text-base text-ink">
                  Fynnestlady Skincare
                </p>
              </div>
            </div>
          </div>

          {/* Boutique copy & CTAs */}
          <div className="flex flex-col justify-center gap-6 bg-gradient-to-br from-[#fcfaf7] via-[#f9f2ea] to-[#f2e6db] p-6 sm:p-10 lg:col-span-6 lg:p-12 xl:p-14">
            <div className="space-y-4">
              <p className="m-0 text-caption font-bold uppercase tracking-[0.16em] text-primary">
                Fynnestlady Skincare &bull; Crafted for Your Routine
              </p>
              <h1
                id="home-hero-title"
                className="font-display m-0 text-[clamp(2.35rem,4.5vw,3.9rem)] leading-[1.06] text-ink"
              >
                Discover your{" "}
                <span className="text-primary">Fynnest glow.</span>
              </h1>
              <p className="m-0 max-w-[32rem] text-body text-ink-muted">
                Your skin. Your needs. Thoughtful, verified skincare
                formulations shaped by 12 years of hands-on experience in
                complexion care, gentle exfoliation, and everyday radiance.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/shop"
                className="ui-button rounded-full px-6 py-3 text-utility uppercase tracking-wider"
                data-variant="primary"
              >
                <span>Shop Skincare</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="ui-button rounded-full px-6 py-3 text-utility"
                data-variant="secondary"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Ask Our Skincare Team</span>
              </Link>
            </div>

            <dl className="m-0 grid gap-3 border-t border-hairline pt-5 sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <Truck
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-caption font-bold text-ink">
                    Ghana &amp; International Delivery
                  </dt>
                  <dd className="m-0 text-[0.75rem] text-ink-muted">
                    Reliable doorstep dispatch
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-caption font-bold text-ink">
                    Verified Formulations
                  </dt>
                  <dd className="m-0 text-[0.75rem] text-ink-muted">
                    Authentic Fynnestlady line
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Droplets
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-caption font-bold text-ink">
                    12 Years Experience
                  </dt>
                  <dd className="m-0 text-[0.75rem] text-ink-muted">
                    Personal skincare guidance
                  </dd>
                </div>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
