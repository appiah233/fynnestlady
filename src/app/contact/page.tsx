import Image from "next/image";
import Link from "next/link";
import {
  Clock,
  Droplets,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { fetchAllProducts } from "@/lib/data/products.server";
import { isMessageTopic, type MessageTopic } from "@/lib/data/messages";
import { ContactForm } from "@/components/contact/contact-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact & Skincare Support | Fynnestlady Skincare",
  description:
    "Message the Fynnestlady Skincare team for product inquiries, order support, wholesale questions, or personalised routine guidance.",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string; product?: string }>;
}) {
  const [products, params] = await Promise.all([
    fetchAllProducts(),
    searchParams,
  ]);

  const initialTopic: MessageTopic = isMessageTopic(params?.topic)
    ? params.topic
    : "general";

  const productOptions = products.map((p) => ({
    slug: p.slug,
    name: p.name,
    category: p.category,
  }));

  const initialProductSlug =
    params?.product && productOptions.some((p) => p.slug === params.product)
      ? params.product
      : "";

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
            <span className="font-medium text-[#111111]">Contact</span>
          </nav>
        </div>
      </div>

      {/* Crisp Architectural Header Band */}
      <section className="border-b border-[#eeeeee] bg-gradient-to-r from-[#eef1f5] via-[#f7f8fa] to-[#eaedf2] py-10 sm:py-14">
        <div className="container-page">
          <div className="mx-auto flex max-w-[1360px] flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-[42rem] space-y-2.5">
              <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7c184a]">
                Customer Care &amp; Skincare Guidance
              </p>
              <h1 className="m-0 text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] text-[#111111] sm:text-[40px]">
                Message the Fynnestlady Team
              </h1>
              <p className="m-0 text-[15px] leading-relaxed text-[#444444]">
                Whether you are choosing between formulations, checking on an
                order, or building a thoughtful daily routine, send us a message
                and our team will respond directly.
              </p>
            </div>

            <div className="flex items-center gap-4 self-start rounded-[12px] border border-[#eeeeee] bg-white p-4 shadow-xs md:self-auto">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-[#eeeeee] bg-white p-1">
                <Image
                  src="/brand/fynnestlady-logo.jpeg"
                  alt="Fynnestlady Skincare brand emblem"
                  fill
                  sizes="56px"
                  className="object-contain p-1"
                />
              </div>
              <div className="leading-snug">
                <p className="m-0 text-[16px] font-semibold text-[#111111]">
                  Fynnestlady Skincare
                </p>
                <p className="m-0 text-[13px] text-[#666666]">
                  12 Years of Personal Skincare Care
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="container-page py-10 sm:py-14">
        <div className="mx-auto grid max-w-[1360px] gap-8 lg:grid-cols-12">
          {/* Direct Support Information */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="space-y-5 rounded-[12px] border border-[#eeeeee] bg-white p-6">
              <h2 className="m-0 text-[18px] font-semibold text-[#111111]">
                How We Can Help
              </h2>
              <ul className="m-0 list-none space-y-4 p-0">
                <li className="flex items-start gap-3">
                  <span
                    className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white"
                    aria-hidden="true"
                  >
                    <Droplets className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="m-0 text-[14px] font-semibold text-[#111111]">
                      Routine &amp; Product Matching
                    </p>
                    <p className="m-0 text-[13px] text-[#666666]">
                      Ask which cleanser, scrub, toner, or moisturiser fits your
                      skin goals best.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span
                    className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white"
                    aria-hidden="true"
                  >
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="m-0 text-[14px] font-semibold text-[#111111]">
                      Ghana &amp; International Delivery
                    </p>
                    <p className="m-0 text-[13px] text-[#666666]">
                      Questions about dispatch timelines in Accra, nationwide
                      Ghana delivery, or international shipping worldwide.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span
                    className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white"
                    aria-hidden="true"
                  >
                    <Clock className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="m-0 text-[14px] font-semibold text-[#111111]">
                      Customer Care Hours
                    </p>
                    <p className="m-0 text-[13px] text-[#666666]">
                      Monday – Saturday, 9:00 AM – 6:00 PM GMT. Messages are
                      reviewed in the order received.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span
                    className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white"
                    aria-hidden="true"
                  >
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="m-0 text-[14px] font-semibold text-[#111111]">
                      Authentic Formulations
                    </p>
                    <p className="m-0 text-[13px] text-[#666666]">
                      Direct support from the official Fynnestlady Skincare
                      team.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="space-y-3 rounded-[12px] border border-[#eeeeee] bg-[#f9f9f9] p-6">
              <div className="flex items-center gap-2 text-[#7c184a]">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <p className="m-0 text-[12px] font-semibold uppercase tracking-wider">
                  Quick Links
                </p>
              </div>
              <p className="m-0 text-[13px] text-[#666666]">
                Prefer to browse first? Explore our verified products or filter
                by skin concern.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/shop"
                  className="inline-flex min-h-10 items-center justify-center rounded-full bg-[#111111] px-4 text-[13px] font-medium text-white no-underline transition-colors hover:bg-[#7c184a] hover:text-white"
                >
                  Browse All Products
                </Link>
                <Link
                  href="/shop?view=concern"
                  className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#dddddd] bg-white px-4 text-[13px] font-medium text-[#111111] no-underline transition-colors hover:border-[#111111]"
                >
                  Shop by Concern
                </Link>
              </div>
            </div>
          </aside>

          {/* Message Form */}
          <div className="lg:col-span-8">
            <div className="rounded-[12px] border border-[#eeeeee] bg-white p-6 sm:p-8 lg:p-10">
              <div className="mb-6 space-y-1.5 border-b border-[#eeeeee] pb-5">
                <h2 className="m-0 text-[20px] font-semibold text-[#111111]">
                  Send Us a Message
                </h2>
                <p className="m-0 text-[13px] text-[#666666]">
                  Fields marked with <span className="text-[#a12535]">*</span>{" "}
                  are required.
                </p>
              </div>

              <ContactForm
                products={productOptions}
                initialTopic={initialTopic}
                initialProductSlug={initialProductSlug}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
