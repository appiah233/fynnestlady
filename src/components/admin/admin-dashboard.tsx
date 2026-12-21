"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ExternalLink,
  Globe,
  Mail,
  MessageSquare,
  Package,
  Percent,
  ShieldCheck,
  Store,
  Tag,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ShopInsightsPanel } from "@/components/admin/shop-insights-panel";
import type { ShopInsights } from "@/lib/shop-insights";
import { ProductManager } from "@/components/admin/product-manager";
import { DiscountManager } from "@/components/admin/discount-manager";
import { MessageManager } from "@/components/admin/message-manager";
import type { Product } from "@/lib/data/products";
import type { CustomerMessage } from "@/lib/data/messages";
import type { DiscountRule } from "@/lib/data/discounts";

type AdminTab = "products" | "discounts" | "messages";

const TAB_ORDER: AdminTab[] = ["products", "discounts", "messages"];

interface AdminDashboardProps {
  initialProducts: Product[] | null;
  initialMessages: CustomerMessage[] | null;
  initialDiscounts: DiscountRule[];
  insights: ShopInsights;
  sessionMode: string;
  adminEmail?: string | null;
}

export function AdminDashboard({
  initialProducts,
  initialMessages,
  initialDiscounts,
  insights,
  sessionMode,
  adminEmail,
}: AdminDashboardProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts ?? []);
  const [messages, setMessages] = useState<CustomerMessage[]>(initialMessages ?? []);
  const inboxUnavailable = initialMessages === null;
  const [discounts, setDiscounts] = useState<DiscountRule[]>(initialDiscounts);
  const [activeTab, setActiveTab] = useState<AdminTab>("products");

  const inStockCount = products.filter(
    (p) => p.stockStatus === "in-stock",
  ).length;
  const discountedProductsCount = products.filter(
    (p) => typeof p.compareAtPrice === "number" && p.compareAtPrice > p.price,
  ).length;
  const lowStockCount = products.filter((p) => p.stockStatus === "low").length;
  const outOfStockCount = products.filter(
    (p) => p.stockStatus === "out-of-stock",
  ).length;
  const stockAlertCount = lowStockCount + outOfStockCount;

  const activePromoCount = discounts.filter((d) => d.active).length;
  const totalActiveDiscounts = activePromoCount + discountedProductsCount;

  const unreadCount = messages.filter((m) => m.status === "unread").length;

  function handleTabKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const idx = TAB_ORDER.indexOf(activeTab);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setActiveTab(TAB_ORDER[(idx + 1) % TAB_ORDER.length]);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActiveTab(TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length]);
    }
  }

  return (
    <div className="min-h-full bg-[#fafafa] pb-16 pt-6 sm:pt-8">
      <div className="container-page space-y-6">
        {/* Control House Command Header */}
        <header className="rounded-[14px] bg-[#111111] p-5 text-white shadow-sm sm:p-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4 sm:items-center">
              <div className="shrink-0 rounded-full bg-white p-1.5 shadow-sm">
                <Logo width={40} height={40} className="rounded-full" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                    Fynnestlady Control House
                  </h1>
                  {sessionMode === "local-dev" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#f3d6e3]">
                      <AlertTriangle
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Local Dev Mode</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7c184a] px-3 py-1 text-[11px] font-semibold text-white">
                      <ShieldCheck
                        className="h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>Verified Admin</span>
                    </span>
                  )}
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/75 sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 shrink-0 text-white/60" aria-hidden="true" />
                    Manage product listings, image uploads, discounts, and
                    customer messages (Ghana &amp; international)
                  </span>
                  {adminEmail ? (
                    <span className="text-white/90">· {adminEmail}</span>
                  ) : null}
                </p>
              </div>
            </div>

            <nav
              aria-label="Storefront shortcuts"
              className="flex flex-wrap items-center gap-2"
            >
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 hover:text-white"
              >
                <Store className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Storefront</span>
              </Link>
              <Link
                href="/shop"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 hover:text-white"
              >
                <span>Shop</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:bg-[#f3d6e3] hover:text-[#111111]"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Contact</span>
              </Link>
            </nav>
          </div>
        </header>

        {/* 4 Live KPI Cards */}
        <section aria-label="Control House summary metrics">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Active Listings */}
            <div className="rounded-[12px] border border-[#eeeeee] bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#666666]">
                  Active Listings
                </p>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f5] text-[#111111]">
                  <Package className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[#111111]">
                {products.length}
              </p>
              <p className="mt-1 text-xs text-[#666666]">
                <strong className="text-[#286747]">{inStockCount}</strong> in
                stock ·{" "}
                <strong className="text-[#7c184a]">
                  {discountedProductsCount}
                </strong>{" "}
                on sale
              </p>
            </div>

            {/* Active Discounts */}
            <button
              type="button"
              onClick={() => setActiveTab("discounts")}
              className="rounded-[12px] border border-[#eeeeee] bg-white p-5 text-left transition-colors hover:border-[#111111]"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#666666]">
                  Active Discounts
                </p>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f7eaf0] text-[#7c184a]">
                  <Tag className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[#111111]">
                {totalActiveDiscounts}
              </p>
              <p className="mt-1 text-xs text-[#666666]">
                {activePromoCount} promo{" "}
                {activePromoCount === 1 ? "code" : "codes"} ·{" "}
                {discountedProductsCount} product{" "}
                {discountedProductsCount === 1 ? "markdown" : "markdowns"}
              </p>
            </button>

            {/* Stock Alerts */}
            <div
              className={`rounded-[12px] border p-5 ${
                stockAlertCount > 0
                  ? "border-[#e5cfa3] bg-[#fdfaf2]"
                  : "border-[#eeeeee] bg-white"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#666666]">
                  Stock Alerts
                </p>
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${
                    stockAlertCount > 0
                      ? "bg-[#8a651c] text-white"
                      : "bg-[#f5f5f5] text-[#666666]"
                  }`}
                >
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[#111111]">
                {stockAlertCount}
              </p>
              <p className="mt-1 text-xs text-[#666666]">
                {stockAlertCount > 0
                  ? `${lowStockCount} low stock · ${outOfStockCount} out of stock`
                  : "All listings well stocked"}
              </p>
            </div>

            {/* Unread Messages */}
            <button
              type="button"
              onClick={() => setActiveTab("messages")}
              className={`rounded-[12px] border p-5 text-left transition-colors ${
                unreadCount > 0
                  ? "border-[#7c184a] bg-[#fdf6f9] hover:bg-[#f9eaf1]"
                  : "border-[#eeeeee] bg-white hover:border-[#111111]"
              }`}
            >
              <div className="flex items-center justify-between">
                <p
                  className={`text-[11px] font-bold uppercase tracking-[0.12em] ${
                    unreadCount > 0 ? "text-[#7c184a]" : "text-[#666666]"
                  }`}
                >
                  Unread Messages
                </p>
                <span
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${
                    unreadCount > 0
                      ? "bg-[#7c184a] text-white"
                      : "bg-[#f5f5f5] text-[#666666]"
                  }`}
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-semibold tracking-tight text-[#111111]">
                {inboxUnavailable ? "—" : unreadCount}
              </p>
              <p className="mt-1 text-xs text-[#666666]">
                {inboxUnavailable
                  ? "Customer inbox unavailable"
                  : unreadCount > 0
                    ? "Click to review unread inbox"
                    : `${messages.length} total messages · all read`}
              </p>
            </button>
          </div>
        </section>

        <ShopInsightsPanel insights={insights} />

        {/* 3 Accessible Control Tabs */}
        <div className="rounded-[14px] border border-[#eeeeee] bg-white">
          <div
            role="tablist"
            aria-label="Control House sections"
            className="flex flex-wrap gap-1 border-b border-[#eeeeee] px-4 pt-3 sm:px-6"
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
              className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === "products"
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-[#666666] hover:text-[#111111]"
              }`}
            >
              <Package className="h-4 w-4" aria-hidden="true" />
              <span>Products &amp; Uploads</span>
              <span className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-xs font-semibold text-[#111111]">
                {products.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-discounts"
              aria-selected={activeTab === "discounts"}
              aria-controls="panel-discounts"
              tabIndex={activeTab === "discounts" ? 0 : -1}
              onClick={() => setActiveTab("discounts")}
              onKeyDown={handleTabKeyDown}
              className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === "discounts"
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-[#666666] hover:text-[#111111]"
              }`}
            >
              <Percent className="h-4 w-4" aria-hidden="true" />
              <span>Discounts &amp; Promos</span>
              <span className="rounded-full bg-[#f7eaf0] px-2 py-0.5 text-xs font-semibold text-[#7c184a]">
                {discounts.length}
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
              className={`inline-flex min-h-[44px] items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
                activeTab === "messages"
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-[#666666] hover:text-[#111111]"
              }`}
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Customer Messages</span>
              {unreadCount > 0 ? (
                <span className="rounded-full bg-[#7c184a] px-2 py-0.5 text-xs font-semibold text-white">
                  {unreadCount} unread
                </span>
              ) : (
                <span className="rounded-full bg-[#f3f4f6] px-2 py-0.5 text-xs font-semibold text-[#111111]">
                  {inboxUnavailable ? (
                    <><span aria-hidden="true">—</span><span className="sr-only">Unavailable</span></>
                  ) : messages.length}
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
                {initialProducts === null ? (
                  <p role="status" className="rounded-[12px] border border-[#eeeeee] p-5 text-sm text-[#666666]">
                    Catalogue storage is unavailable. No products can be edited or uploaded right now.
                  </p>
                ) : (
                  <ProductManager products={products} onProductsChange={setProducts} />
                )}
              </div>
            ) : activeTab === "discounts" ? (
              <div
                role="tabpanel"
                id="panel-discounts"
                aria-labelledby="tab-discounts"
              >
                <DiscountManager
                  discounts={discounts}
                  onDiscountsChange={setDiscounts}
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
                  unavailable={inboxUnavailable}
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
