"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ExternalLink,
  Inbox,
  Mail,
  Package,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ProductManager } from "@/components/admin/product-manager";
import { MessageManager } from "@/components/admin/message-manager";
import type { Product } from "@/lib/data/products";
import type { CustomerMessage } from "@/lib/data/messages";

type AdminTab = "products" | "messages";

interface AdminDashboardProps {
  initialProducts: Product[];
  initialMessages: CustomerMessage[];
  sessionMode: string;
  adminEmail?: string | null;
}

export function AdminDashboard({
  initialProducts,
  initialMessages,
  sessionMode,
  adminEmail,
}: AdminDashboardProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [messages, setMessages] = useState<CustomerMessage[]>(initialMessages);
  const [activeTab, setActiveTab] = useState<AdminTab>("products");

  const inStockCount = products.filter(
    (p) => p.stockStatus === "in-stock",
  ).length;
  const lowStockCount = products.filter((p) => p.stockStatus === "low").length;
  const outOfStockCount = products.filter(
    (p) => p.stockStatus === "out-of-stock",
  ).length;
  const stockAlertCount = lowStockCount + outOfStockCount;

  const unreadCount = messages.filter((m) => m.status === "unread").length;
  const repliedCount = messages.filter((m) => m.status === "replied").length;

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      setActiveTab((prev) => (prev === "products" ? "messages" : "products"));
    }
  }

  return (
    <div className="min-h-full bg-[var(--background)] pb-16 pt-6 sm:pt-8">
      <div className="container-page space-y-6">
        {/* Branded Admin Header */}
        <header className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3.5 sm:items-center">
              <div className="shrink-0 rounded-[var(--radius-md)] border border-[var(--hairline)] bg-[var(--surface-panel)] p-1.5">
                <Logo width={44} height={44} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl text-[var(--foreground)] sm:text-3xl">
                    Fynnestlady Admin
                  </h1>
                  {sessionMode === "local-dev" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        Local Dev Mode — Configure Clerk + ADMIN_EMAILS for
                        production auth
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary-soft)] px-3 py-1 text-xs font-bold text-[var(--primary)]">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Verified Admin</span>
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                  Manage skincare product listings, inventory availability, and
                  customer inquiries.
                  {adminEmail ? (
                    <span className="ml-1.5 font-semibold text-[var(--foreground)]">
                      Signed in as {adminEmail}
                    </span>
                  ) : null}
                </p>
              </div>
            </div>

            <nav
              aria-label="Storefront shortcuts"
              className="flex flex-wrap items-center gap-2.5"
            >
              <Link
                href="/"
                className="ui-button text-sm"
                data-variant="quiet"
              >
                <Store className="h-4 w-4" aria-hidden="true" />
                Storefront
              </Link>
              <Link
                href="/shop"
                className="ui-button text-sm"
                data-variant="secondary"
              >
                <span>View Shop</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </Link>
            </nav>
          </div>
        </header>

        {/* KPI Summary Cards */}
        <section aria-label="Dashboard summary metrics">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Total Listings */}
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Total Listings
                </p>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                  <Package className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-display mt-3 text-3xl text-[var(--foreground)]">
                {products.length}
              </p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                <strong className="text-[var(--success)]">
                  {inStockCount}
                </strong>{" "}
                active in-stock
              </p>
            </div>

            {/* Low / Out of Stock Alerts */}
            <div
              className={`rounded-[var(--radius-md)] border p-5 shadow-sm ${
                stockAlertCount > 0
                  ? "border-[var(--accent)]/45 bg-[var(--accent-soft)]"
                  : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Stock Alerts
                </p>
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${
                    stockAlertCount > 0
                      ? "bg-[var(--accent)] text-white"
                      : "bg-[var(--surface-muted)] text-[var(--muted-foreground)]"
                  }`}
                >
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-display mt-3 text-3xl text-[var(--foreground)]">
                {stockAlertCount}
              </p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                {stockAlertCount > 0
                  ? `${lowStockCount} low stock · ${outOfStockCount} out of stock`
                  : "All listings well stocked"}
              </p>
            </div>

            {/* Total Customer Messages */}
            <div className="rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                  Customer Messages
                </p>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--foreground)]">
                  <Inbox className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-display mt-3 text-3xl text-[var(--foreground)]">
                {messages.length}
              </p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                {repliedCount} replied so far
              </p>
            </div>

            {/* Unread Messages */}
            <button
              type="button"
              onClick={() => setActiveTab("messages")}
              className={`rounded-[var(--radius-md)] border p-5 text-left shadow-sm transition-colors ${
                unreadCount > 0
                  ? "border-[var(--primary)] bg-[var(--primary-soft)] hover:bg-[#f2dce7]"
                  : "border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)]"
              }`}
            >
              <div className="flex items-center justify-between">
                <p
                  className={`text-xs font-bold uppercase tracking-wider ${
                    unreadCount > 0
                      ? "text-[var(--primary)]"
                      : "text-[var(--muted-foreground)]"
                  }`}
                >
                  Unread Messages
                </p>
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${
                    unreadCount > 0
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--surface-muted)] text-[var(--muted-foreground)]"
                  }`}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-display mt-3 text-3xl text-[var(--foreground)]">
                {unreadCount}
              </p>
              <p className="mt-1 text-xs text-[var(--muted-foreground)]">
                {unreadCount > 0
                  ? "Click to review unread inbox"
                  : "Inbox is all caught up"}
              </p>
            </button>
          </div>
        </section>

        {/* Tab Navigation */}
        <div className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface)] shadow-sm">
          <div
            role="tablist"
            aria-label="Admin management sections"
            className="flex flex-wrap gap-2 border-b border-[var(--hairline)] px-4 pt-3 sm:px-6"
          >
            <button
              type="button"
              role="tab"
              id="tab-products"
              aria-selected={activeTab === "products"}
              aria-controls="panel-products"
              tabIndex={activeTab === "products" ? 0 : -1}
              onClick={() => setActiveTab("products")}
              onKeyDown={handleTabKeyDown}
              className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-bold transition-colors ${
                activeTab === "products"
                  ? "border-[var(--primary)] text-[var(--primary)]"
                  : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <Package className="h-4 w-4" aria-hidden="true" />
              <span>Product Listings</span>
              <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-xs text-[var(--foreground)]">
                {products.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-messages"
              aria-selected={activeTab === "messages"}
              aria-controls="panel-messages"
              tabIndex={activeTab === "messages" ? 0 : -1}
              onClick={() => setActiveTab("messages")}
              onKeyDown={handleTabKeyDown}
              className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-bold transition-colors ${
                activeTab === "messages"
                  ? "border-[var(--primary)] text-[var(--primary)]"
                  : "border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              <Inbox className="h-4 w-4" aria-hidden="true" />
              <span>Customer Messages</span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-[var(--primary)] px-2 py-0.5 text-xs font-bold text-white">
                  {unreadCount} unread
                </span>
              ) : (
                <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-xs text-[var(--foreground)]">
                  {messages.length}
                </span>
              )}
            </button>
          </div>

          <div className="p-4 sm:p-6">
            {activeTab === "products" ? (
              <div
                role="tabpanel"
                id="panel-products"
                aria-labelledby="tab-products"
              >
                <ProductManager
                  products={products}
                  onProductsChange={setProducts}
                />
              </div>
            ) : (
              <div
                role="tabpanel"
                id="panel-messages"
                aria-labelledby="tab-messages"
              >
                <MessageManager
                  messages={messages}
                  onMessagesChange={setMessages}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
