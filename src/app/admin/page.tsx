import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { getAdminSession } from "@/lib/auth/admin.server";
import { listDiscounts, listManagedProducts } from "@/lib/data/store.server";
import { readShopInsights } from "@/lib/data/shop-insights.server";
import { durableCatalogueEnabled, listDurableProducts } from "@/lib/data/catalogue-durable.server";
import { listInboxMessages } from "@/lib/data/customer-inbox.server";
import { shippingEnabled } from "@/lib/shipping/shipping.server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Fynnestlady Control House — Admin Dashboard",
  description:
    "Manage Fynnestlady Skincare product listings, image uploads, promo discounts, and customer messages.",
};

export default async function AdminPage() {
  const session = await getAdminSession();

  if (!session.authorized) {
    const isForbidden = session.reason === "forbidden";

    return (
      <section className="container-page py-14 sm:py-24">
        <div className="mx-auto max-w-lg rounded-[14px] border border-[#eeeeee] bg-white p-7 shadow-sm sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="mb-5 rounded-full border border-[#eeeeee] bg-white p-2.5 shadow-sm">
              <Logo width={56} height={56} className="rounded-full" />
            </div>

            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#7c184a]">
              Fynnestlady Control House
            </p>

            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#eeeeee] bg-[#fafafa] px-3.5 py-1.5 text-xs font-semibold text-[#111111]">
              {isForbidden ? (
                <>
                  <ShieldAlert
                    className="h-4 w-4 text-[#7c184a]"
                    aria-hidden="true"
                  />
                  <span>Account Not Authorized</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 text-[#7c184a]" aria-hidden="true" />
                  <span>Admin Sign-In Required</span>
                </>
              )}
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-[#111111] sm:text-3xl">
              {isForbidden ? "Access Restricted" : "Sign In to Control House"}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-[#666666]">
              {isForbidden ? (
                <>
                  Your account
                  {session.email ? (
                    <>
                      {" "}
                      (<strong className="text-[#111111]">{session.email}</strong>)
                    </>
                  ) : null}{" "}
                  is signed in, but it does not have admin permissions or is not
                  listed in the Fynnestlady admin allowlist. Contact the store
                  owner to request access.
                </>
              ) : (
                "Sign in with an authorized Fynnestlady administrator account to manage product listings, image uploads, promo discounts, and customer inquiries."
              )}
            </p>

            <div className="mt-7 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
              {!isForbidden && (
                <Link
                  href="/sign-in?continue=admin"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#111111] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c184a] hover:text-white sm:w-auto"
                >
                  Sign In to Admin
                </Link>
              )}
              <Link
                href="/shop"
                className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors sm:w-auto ${
                  isForbidden
                    ? "bg-[#111111] text-white hover:bg-[#7c184a] hover:text-white"
                    : "border border-[#dddddd] bg-white text-[#111111] hover:border-[#111111] hover:text-[#111111]"
                }`}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Shop</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const [products, messages, discounts, insights] = await Promise.all([
    durableCatalogueEnabled()
      ? session.mode === "clerk" ? listDurableProducts().catch(() => null) : null
      : listManagedProducts(),
    listInboxMessages(session).catch(() => null),
    listDiscounts(),
    readShopInsights(),
  ]);

  const dashboard = (
    <AdminDashboard
      initialProducts={products}
      initialMessages={messages}
      initialDiscounts={discounts}
      insights={insights}
      sessionMode={session.mode}
      adminEmail={session.email ?? null}
    />
  );
  if (!shippingEnabled() || session.mode !== "clerk") return dashboard;
  return (
    <>
      <div className="container-page pt-5"><Link href="/admin/shipping" className="inline-flex min-h-11 items-center rounded-full bg-[#7c184a] px-6 text-sm font-semibold text-white">Delivery and tracking (test)</Link></div>
      {dashboard}
    </>
  );
}
