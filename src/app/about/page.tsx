import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Award, MessageCircle, ShieldCheck, UserCheck } from "lucide-react";

export const metadata = {
  title: "Our Approach | Fynnestlady Skincare",
  description:
    "12 years of experience in acne-focused skincare, complexion improvement, and personalised skincare solutions across Ghana and internationally.",
};

const PRINCIPLES = [
  {
    icon: Award,
    title: "Experience That Matters",
    body: "With 12 years in skincare, we bring experience and a focused approach to helping customers navigate their skincare concerns.",
  },
  {
    icon: ShieldCheck,
    title: "Skincare With a Purpose",
    body: "We specialise in acne care and complexion improvement, offering products for specific skincare concerns and everyday skin maintenance.",
  },
  {
    icon: UserCheck,
    title: "A Personal Approach",
    body: "We recognise that your skin is unique. We encourage you to share your concerns so we can help you explore suitable products for your needs.",
  },
  {
    icon: MessageCircle,
    title: "Your Confidence Matters",
    body: "We want you to feel informed, supported, and confident in the skincare choices you make—without unrealistic overnight promises.",
  },
];

export default function AboutPage() {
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
            <span className="font-medium text-[#111111]">Our Approach</span>
          </nav>
        </div>
      </div>

      {/* Crisp Architectural Header Banner */}
      <section className="border-b border-[#eeeeee] bg-gradient-to-r from-[#eef1f5] via-[#f7f8fa] to-[#eaedf2] py-12 sm:py-16">
        <div className="container-page">
          <div className="mx-auto flex max-w-[1360px] flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-[44rem] space-y-3">
              <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7c184a]">
                About Fynnestlady
              </p>
              <h1 className="m-0 text-[32px] font-semibold leading-[1.1] tracking-[-0.025em] text-[#111111] sm:text-[42px]">
                Your Skin. Your Needs. Your Fynnest Glow.
              </h1>
              <p className="m-0 text-[15px] leading-relaxed text-[#444444] sm:text-[16px]">
                12 Years of Experience. A Personal Approach to Your Skin.
              </p>
            </div>

            <div className="flex items-center gap-4 self-start rounded-[12px] border border-[#eeeeee] bg-white p-4 shadow-xs md:self-auto">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[#eeeeee] bg-white p-1">
                <Image
                  src="/brand/fynnestlady-logo.jpeg"
                  alt="Fynnestlady Skincare brand emblem"
                  fill
                  sizes="64px"
                  className="object-contain p-1"
                />
              </div>
              <div className="leading-snug">
                <p className="m-0 text-[16px] font-semibold text-[#111111]">
                  Fynnestlady Skincare
                </p>
                <p className="m-0 text-[13px] text-[#666666]">
                  You&rsquo;re the Fynnest&hellip;Be it.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Story + Philosophy 2-Column Section */}
      <section className="py-12 sm:py-16">
        <div className="container-page">
          <div className="mx-auto grid max-w-[1360px] gap-6 lg:grid-cols-2">
            <article className="space-y-4 rounded-[12px] border border-[#eeeeee] bg-white p-6 sm:p-8">
              <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#7c184a]">
                Our Heritage
              </p>
              <h2 className="m-0 text-[24px] font-semibold tracking-[-0.02em] text-[#111111]">
                12 Years of Experience
              </h2>
              <p className="m-0 text-[15px] leading-relaxed text-[#555555]">
                At Fynnestlady Skincare, we believe that beautiful skin begins
                with understanding your skin. With 12 years of experience in the
                skincare industry, we specialise in acne-focused skincare,
                complexion improvement, and personalised skincare solutions
                designed around individual skin concerns and goals.
              </p>
              <p className="m-0 text-[15px] leading-relaxed text-[#555555]">
                We understand how frustrating it can be to struggle with
                recurring breakouts, stubborn blemishes, uneven skin tone, dark
                spots, and a complexion that doesn&rsquo;t reflect how confident
                you want to feel. That&rsquo;s where Fynnestlady comes in.
              </p>
            </article>

            <article className="space-y-4 rounded-[12px] border border-[#eeeeee] bg-[#f9f9f9] p-6 sm:p-8">
              <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#8a651c]">
                Our Philosophy
              </p>
              <h2 className="m-0 text-[24px] font-semibold tracking-[-0.02em] text-[#111111]">
                Every Skin Is Different
              </h2>
              <p className="m-0 text-[15px] leading-relaxed text-[#555555]">
                What works for one person may not be suitable for another.
                Skincare should go beyond simply buying products—it should begin
                with understanding your skin, identifying your concerns, and
                exploring products that align with your individual needs.
              </p>
              <p className="m-0 text-[15px] leading-relaxed text-[#555555]">
                We don&rsquo;t believe in unrealistic overnight promises or
                one-size-fits-all solutions. We believe in thoughtful product
                choices, consistent skincare, and helping you understand what
                your skin needs.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* 4-Card Principles Grid */}
      <section className="border-y border-[#eeeeee] bg-[#f9f9f9] py-12 sm:py-16">
        <div className="container-page">
          <div className="mx-auto max-w-[1360px] space-y-8">
            <div className="space-y-1.5">
              <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#7c184a]">
                Why Fynnestlady
              </p>
              <h2 className="m-0 text-[26px] font-semibold tracking-[-0.02em] text-[#111111]">
                What Makes Fynnestlady Different?
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {PRINCIPLES.map(({ icon: Icon, title, body }) => (
                <article
                  key={title}
                  className="space-y-3.5 rounded-[12px] border border-[#eeeeee] bg-white p-6"
                >
                  <span
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#111111] text-white"
                    aria-hidden="true"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="m-0 text-[17px] font-semibold text-[#111111]">
                    {title}
                  </h3>
                  <p className="m-0 text-[14px] leading-relaxed text-[#555555]">
                    {body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="bg-white py-14 sm:py-20">
        <div className="container-page">
          <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-6 rounded-[14px] border border-[#eeeeee] bg-[#f9f9f9] p-8 sm:p-10 md:flex-row md:items-center">
            <div className="max-w-[38rem] space-y-2">
              <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#7c184a]">
                Be the Fynnest. Feel the Fynnest Effect.
              </p>
              <h2 className="m-0 text-[26px] font-semibold tracking-[-0.02em] text-[#111111]">
                Your Skincare Journey Starts Here
              </h2>
              <p className="m-0 text-[15px] leading-relaxed text-[#555555]">
                Explore our verified formulations or message our team for
                personalised skincare recommendations across Ghana and
                internationally.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-[14px] font-medium text-white no-underline transition-colors hover:bg-[#7c184a] hover:text-white"
              >
                <span>Shop Skincare</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/contact?topic=skincare-routine"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#111111] bg-white px-6 text-[14px] font-medium text-[#111111] no-underline transition-colors hover:bg-[#f5f5f5]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Ask Our Team</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
