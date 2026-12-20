import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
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
    params?.product &&
    productOptions.some((p) => p.slug === params.product)
      ? params.product
      : "";

  return (
    <div>
      {/* Editorial Contact Header */}
      <section className="border-b border-hairline bg-surface-raised">
        <div className="container-page py-12 sm:py-16">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-[42rem] space-y-3">
              <p className="m-0 text-utility font-bold uppercase tracking-[0.16em] text-primary">
                Customer Care &amp; Skincare Guidance
              </p>
              <h1 className="font-display text-heading m-0 text-ink">
                Message the Fynnestlady Team
              </h1>
              <p className="m-0 text-body text-ink-muted">
                Whether you are choosing between formulations, checking on an
                order, or building a thoughtful daily routine, send us a message
                and our team will respond directly.
              </p>
            </div>

            <div className="flex items-center gap-4 rounded-[var(--radius-lg)] border border-hairline bg-surface-panel p-4 shadow-sm">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-hairline bg-white">
                <Image
                  src="/brand/fynnestlady-logo.jpeg"
                  alt="Fynnestlady Skincare brand emblem"
                  fill
                  sizes="64px"
                  className="object-contain p-1"
                />
              </div>
              <div className="leading-snug">
                <p className="m-0 font-display text-lg text-ink">
                  Fynnestlady Skincare
                </p>
                <p className="m-0 text-caption text-ink-muted">
                  12 Years of Personal Skincare Care
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="container-page py-12 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Direct Support Information */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="ui-card--panel space-y-5 p-6 shadow-sm">
              <h2 className="font-display text-subheading m-0 text-ink">
                How We Can Help
              </h2>
              <ul className="m-0 list-none space-y-4 p-0">
                <li className="flex items-start gap-3">
                  <Sparkles
                    className="mt-0.5 h-5 w-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="m-0 text-body-sm font-bold text-ink">
                      Routine &amp; Product Matching
                    </p>
                    <p className="m-0 text-caption text-ink-muted">
                      Ask which cleanser, scrub, toner, or moisturiser fits your
                      skin goals best.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin
                    className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="m-0 text-body-sm font-bold text-ink">
                      Nationwide Ghana Delivery
                    </p>
                    <p className="m-0 text-caption text-ink-muted">
                      Questions about dispatch timelines, Accra delivery, or
                      regional couriers.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Clock
                    className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="m-0 text-body-sm font-bold text-ink">
                      Customer Care Hours
                    </p>
                    <p className="m-0 text-caption text-ink-muted">
                      Monday – Saturday, 9:00 AM – 6:00 PM GMT. Messages are
                      reviewed in the order received.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <ShieldCheck
                    className="mt-0.5 h-5 w-5 shrink-0 text-success"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="m-0 text-body-sm font-bold text-ink">
                      Authentic Formulations
                    </p>
                    <p className="m-0 text-caption text-ink-muted">
                      Direct support from the official Fynnestlady Skincare
                      team.
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="ui-card--raised space-y-3 p-6">
              <div className="flex items-center gap-2 text-primary">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <p className="m-0 text-caption font-bold uppercase tracking-wider">
                  Quick Links
                </p>
              </div>
              <p className="m-0 text-body-sm text-ink-muted">
                Prefer to browse first? Explore our verified products or filter
                by skin concern.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/shop"
                  className="ui-button px-4 py-2 text-caption"
                  data-variant="secondary"
                >
                  Browse All Products
                </Link>
                <Link
                  href="/shop?view=concern"
                  className="ui-button px-4 py-2 text-caption"
                  data-variant="quiet"
                >
                  Shop by Concern
                </Link>
              </div>
            </div>
          </aside>

          {/* Message Form */}
          <div className="lg:col-span-8">
            <div className="ui-card--panel p-6 shadow-sm sm:p-8 lg:p-10">
              <div className="mb-6 space-y-1.5 border-b border-hairline pb-5">
                <h2 className="font-display text-subheading m-0 text-ink">
                  Send Us a Message
                </h2>
                <p className="m-0 text-body-sm text-ink-muted">
                  Fields marked with <span className="text-danger">*</span> are
                  required.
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
