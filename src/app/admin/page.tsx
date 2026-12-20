import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Lock, ShieldAlert } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { getAdminSession } from "@/lib/auth/admin.server";
import {
  listCustomerMessages,
  listManagedProducts,
} from "@/lib/data/store.server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard — Fynnestlady Skincare",
  description:
    "Manage Fynnestlady Skincare product listings, stock status, and customer messages.",
};

export default async function AdminPage() {
  const session = await getAdminSession();

  if (!session.authorized) {
    const isForbidden = session.reason === "forbidden";

    return (
      <section className="container-page py-12 sm:py-20">
        <div className="mx-auto max-w-lg rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-md sm:p-10">
          <div className="flex flex-col items-center text-center">
            <div className="mb-5 rounded-[var(--radius-md)] border border-[var(--hairline)] bg-[var(--surface-panel)] p-2 shadow-sm">
              <Logo width={64} height={64} />
            </div>

            <p className="home-eyebrow mb-2">Fynnestlady Admin Portal</p>

            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-[var(--primary-soft)] px-3.5 py-1.5 text-xs font-bold text-[var(--primary)]">
              {isForbidden ? (
                <>
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  <span>Account Not Authorized</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>Sign-In Required</span>
                </>
              )}
            </div>

            <h1 className="font-display text-heading mb-3 text-[var(--foreground)]">
              {isForbidden ? "Access Restricted" : "Admin Sign-In Required"}
            </h1>

            <p className="text-body-sm mb-6 text-[var(--muted-foreground)]">
              {isForbidden ? (
                <>
                  Your account
                  {session.email ? (
                    <>
                      {" "}
                      (<strong className="text-[var(--foreground)]">{session.email}</strong>)
                    </>
                  ) : null}{" "}
                  is signed in, but it does not have admin permissions or is not
                  listed in the Fynnestlady admin allowlist. Contact the store
                  owner to request access.
                </>
              ) : (
                "Please sign in with an authorized Fynnestlady administrator account to manage product listings and customer messages."
              )}
            </p>

            <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
              {!isForbidden && (
                <Link
                  href="/sign-in"
                  className="ui-button w-full sm:w-auto"
                  data-variant="primary"
                >
                  Sign In to Admin
                </Link>
              )}
              <Link
                href="/shop"
                className="ui-button w-full sm:w-auto"
                data-variant={isForbidden ? "primary" : "secondary"}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Shop
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const [products, messages] = await Promise.all([
    listManagedProducts(),
    listCustomerMessages(),
  ]);

  return (
    <AdminDashboard
      initialProducts={products}
      initialMessages={messages}
      sessionMode={session.mode}
      adminEmail={session.email ?? null}
    />
  );
}
