"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle, ArrowUpRight, ChevronRight, ExternalLink, Gauge, LayoutDashboard,
  Mail, Package, Percent, ShieldCheck, ShoppingBag, Store,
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

const sections = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, title: "Shop overview", description: "A clear view of shop performance and what needs your attention." },
  { id: "products", label: "Catalogue", icon: Package, title: "Catalogue", description: "Manage your products, prices, stock and product photography." },
  { id: "discounts", label: "Promotions", icon: Percent, title: "Promotions", description: "Manage promo codes and product markdowns." },
  { id: "messages", label: "Inbox", icon: Mail, title: "Customer inbox", description: "Review customer inquiries and organise follow-ups." },
  { id: "insights", label: "Shop insights", icon: Gauge, title: "Shop insights", description: "Understand opted-in traffic, active carts and verified sales." },
] as const;
type AdminTab = typeof sections[number]["id"];
type StockFilter = "all" | "attention";
type InboxFilter = "all" | "unread";

interface AdminDashboardProps {
  initialProducts: Product[] | null;
  initialMessages: CustomerMessage[] | null;
  initialDiscounts: DiscountRule[];
  insights: ShopInsights;
  sessionMode: string;
  adminEmail?: string | null;
}

const metricStyle = "group min-w-0 rounded-2xl border border-[#e8e1e5] bg-white p-4 text-left shadow-sm transition-colors hover:border-[#7c184a] sm:p-5";
const actionStyle = "group flex min-h-16 w-full items-center gap-3 rounded-xl border border-[#eee7eb] bg-white p-3 text-left transition-colors hover:border-[#7c184a] hover:bg-[#fff9fc]";

export function AdminDashboard({
  initialProducts, initialMessages, initialDiscounts, insights, sessionMode, adminEmail,
}: AdminDashboardProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts ?? []);
  const [messages, setMessages] = useState<CustomerMessage[]>(initialMessages ?? []);
  const [discounts, setDiscounts] = useState<DiscountRule[]>(initialDiscounts);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>("all");
  const [catalogueEditorState, setCatalogueEditorState] = useState<"closed" | "editing" | "busy">("closed");
  const tabs = useRef<Partial<Record<AdminTab, HTMLButtonElement | null>>>({});
  const titleRef = useRef<HTMLHeadingElement>(null);
  const catalogueUnavailable = initialProducts === null;
  const inboxUnavailable = initialMessages === null;
  const inStock = products.filter(p => p.stockStatus === "in-stock").length;
  const lowStock = products.filter(p => p.stockStatus === "low").length;
  const outOfStock = products.filter(p => p.stockStatus === "out-of-stock").length;
  const alerts = lowStock + outOfStock;
  const markdowns = products.filter(p => typeof p.compareAtPrice === "number" && p.compareAtPrice > p.price).length;
  const promos = discounts.filter(d => d.active).length;
  const unread = messages.filter(m => m.status === "unread").length;
  const current = sections.find(s => s.id === activeTab)!;

  function navigate(tab: AdminTab, filter: StockFilter | InboxFilter = "all", focusTitle = false) {
    if (activeTab === "products" && catalogueEditorState !== "closed") {
      if (tab === "products" || catalogueEditorState === "busy") return false;
      if (!window.confirm("Leave the listing editor? Unsaved changes will be discarded.")) return false;
      setCatalogueEditorState("closed");
    }
    setStockFilter(filter === "attention" ? "attention" : "all");
    setInboxFilter(filter === "unread" ? "unread" : "all");
    setActiveTab(tab);
    if (focusTitle) requestAnimationFrame(() => titleRef.current?.focus());
    return true;
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, tab: AdminTab) {
    const index = sections.findIndex(s => s.id === tab);
    let next: AdminTab;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown": next = sections[(index + 1) % sections.length].id; break;
      case "ArrowLeft":
      case "ArrowUp": next = sections[(index + sections.length - 1) % sections.length].id; break;
      case "Home": next = sections[0].id; break;
      case "End": next = sections[sections.length - 1].id; break;
      default: return;
    }
    event.preventDefault();
    if (navigate(next)) tabs.current[next]?.focus();
  }

  const metrics = [
    { label: "Product listings", value: catalogueUnavailable ? "—" : products.length, detail: catalogueUnavailable ? "Catalogue unavailable" : `${inStock} in stock · ${markdowns} on sale`, icon: Package, tone: "bg-[#f4e7ef] text-[#7c184a]", action: () => navigate("products", "all", true) },
    { label: "Stock alerts", value: catalogueUnavailable ? "—" : alerts, detail: catalogueUnavailable ? "Catalogue unavailable" : `${lowStock} low · ${outOfStock} out of stock`, icon: AlertTriangle, tone: "bg-[#fbefd9] text-[#805414]", action: () => navigate("products", "attention", true) },
    { label: "Enabled promo codes", value: promos, detail: catalogueUnavailable ? "Markdowns unavailable" : `${markdowns} product markdowns`, icon: Percent, tone: "bg-[#e9f2ed] text-[#286747]", action: () => navigate("discounts", "all", true) },
    { label: "Unread inquiries", value: inboxUnavailable ? "—" : unread, detail: inboxUnavailable ? "Inbox unavailable" : `${messages.length} total messages`, icon: Mail, tone: "bg-[#f4e7ef] text-[#7c184a]", action: () => navigate("messages", "unread", true) },
  ];

  return (
    <div className="bg-[#f8f5f7] text-[#241b22]">
      <div className="mx-auto grid max-w-[1680px] min-w-0 lg:grid-cols-[235px_minmax(0,1fr)]">
        <aside className="border-b border-[#e6dce2] bg-white p-4 lg:border-b-0 lg:border-r lg:p-5">
          <div className="flex items-center gap-3 border-b border-[#eee7eb] pb-4">
            <Logo width={44} height={44} alt="" className="shrink-0 rounded-xl border border-[#e8e1e5]" />
            <div className="min-w-0">
              <p className="text-base font-semibold tracking-tight">Fynnestlady</p>
              <p className="text-xs text-[#695b65]">Control House</p>
            </div>
          </div>
          <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-[0.13em] text-[#695b65]">Workspace</p>
          <div role="tablist" aria-label="Control House sections" className="grid grid-cols-2 gap-1.5 sm:grid-cols-5 lg:grid-cols-1">
            {sections.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button key={id} ref={el => { tabs.current[id] = el; }}
                  type="button" role="tab" id={`tab-${id}`} aria-selected={active}
                  aria-controls={`panel-${id}`} tabIndex={active ? 0 : -1}
                  onClick={() => navigate(id)} onKeyDown={event => handleTabKeyDown(event, id)}
                  className={`flex min-h-11 min-w-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${active ? "bg-[#7c184a] text-white" : "text-[#554751] hover:bg-[#f8f0f5] hover:text-[#7c184a]"}`}>
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span className="min-w-0 break-words">{label}</span>
                  {id === "messages" && !inboxUnavailable && unread > 0 ? <span className={`ml-auto rounded-full px-1.5 text-xs ${active ? "bg-white text-[#7c184a]" : "bg-[#f2dce8] text-[#7c184a]"}`}>{unread}</span> : null}
                </button>
              );
            })}
          </div>
          <div className="mt-6 hidden border-t border-[#eee7eb] pt-5 lg:block">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.13em] text-[#695b65]">Storefront</p>
            <Link href="/shop" className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-[#554751] hover:bg-[#f8f0f5]"><Store className="h-4 w-4" aria-hidden="true" /> View shop <ExternalLink className="ml-auto h-3.5 w-3.5" aria-hidden="true" /></Link>
            <div className="mt-6 rounded-xl bg-[#f8f5f7] p-3">
              <p className="flex items-center gap-2 text-xs font-semibold text-[#7c184a]"><ShieldCheck className="h-4 w-4" aria-hidden="true" /> Admin workspace</p>
              <p className="mt-1 text-xs leading-relaxed text-[#695b65]">Store controls are restricted to authorised administrators.</p>
            </div>
          </div>
        </aside>

        <div className="min-w-0 space-y-6 p-4 sm:p-6 xl:p-8">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e6dce2] pb-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#695b65]">Store management / {current.label}</p>
              <p className="mt-1 text-sm break-all text-[#695b65]">{adminEmail ?? "Administrator"}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${sessionMode === "local-dev" ? "bg-[#fbefd9] text-[#805414]" : "bg-[#e6f3eb] text-[#286747]"}`}>
                {sessionMode === "local-dev" ? <AlertTriangle className="h-4 w-4" aria-hidden="true" /> : <ShieldCheck className="h-4 w-4" aria-hidden="true" />}
                {sessionMode === "local-dev" ? "Local Dev Mode" : "Verified Admin"}
              </span>
              <Link href="/shop" className="flex min-h-11 items-center gap-2 rounded-xl border border-[#e0d6dc] bg-white px-3 text-sm font-semibold text-[#554751] hover:border-[#7c184a]"><ShoppingBag className="h-4 w-4" aria-hidden="true" /> View shop <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></Link>
            </div>
          </header>
          {sections.filter(section => section.id !== activeTab).map(section => <div key={section.id} id={`panel-${section.id}`} role="tabpanel" aria-labelledby={`tab-${section.id}`} hidden />)}
          <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`} className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <h1 ref={titleRef} tabIndex={-1} className="text-3xl font-semibold tracking-tight sm:text-4xl">{current.title}</h1>
                <p className="mt-1 text-sm leading-relaxed text-[#695b65] sm:text-base">{current.description}</p>
              </div>
              {activeTab === "overview" && <button type="button" onClick={() => navigate("products", "all", true)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#7c184a] px-4 text-sm font-semibold text-white hover:bg-[#5e1238]"><Package className="h-4 w-4" aria-hidden="true" /> Manage catalogue <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></button>}
            </div>

            {activeTab === "overview" && <>
              <section aria-label="Control House summary metrics" className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-4">
                {metrics.map(({ label, value, detail, icon: Icon, tone, action }) => (
                  <button key={label} type="button" onClick={action} className={metricStyle}>
                    <div className="flex items-center justify-between gap-2"><span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" aria-hidden="true" /></span><ArrowUpRight className="h-4 w-4 shrink-0 text-[#695b65] group-hover:text-[#7c184a]" aria-hidden="true" /></div>
                    <p className="mt-3 text-sm font-medium text-[#695b65]">{label}</p>
                    <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#695b65]">{detail}</p>
                  </button>
                ))}
              </section>
              <section aria-labelledby="attention-title" className="rounded-2xl border border-[#e8e1e5] bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 id="attention-title" className="text-lg font-semibold">Daily operations</h2><span className="text-xs font-medium text-[#695b65]">Quick actions</span></div>
                <div className="grid gap-2.5 md:grid-cols-2">
                  <button type="button" onClick={() => navigate("products", "attention", true)} className={actionStyle}>
                    <span className="rounded-lg bg-[#fbefd9] p-2 text-[#805414]"><AlertTriangle className="h-5 w-5" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Review stock</span><span className="block text-xs text-[#695b65]">{catalogueUnavailable ? "Catalogue unavailable" : alerts === 0 ? "No stock alerts" : `${alerts} listings need attention`}</span></span><ChevronRight className="h-4 w-4 shrink-0 text-[#695b65]" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => navigate("messages", "unread", true)} className={actionStyle}>
                    <span className="rounded-lg bg-[#f4e7ef] p-2 text-[#7c184a]"><Mail className="h-5 w-5" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Review unread inbox</span><span className="block text-xs text-[#695b65]">{inboxUnavailable ? "Customer inbox unavailable" : unread === 0 ? "All caught up" : `${unread} unread inquiries`}</span></span><ChevronRight className="h-4 w-4 shrink-0 text-[#695b65]" aria-hidden="true" />
                  </button>
                </div>
              </section>
              <ShopInsightsPanel insights={insights} />
            </>}
            {activeTab === "products" && <section className="min-w-0 rounded-2xl border border-[#e8e1e5] bg-white p-3 shadow-sm sm:p-5">
              {catalogueUnavailable ? <p role="status" className="rounded-xl border border-[#eee7eb] p-5 text-sm text-[#695b65]">Catalogue storage is unavailable. No products can be edited or uploaded right now.</p> : <ProductManager key={stockFilter} initialStockFilter={stockFilter} products={products} onProductsChange={setProducts} onEditorStateChange={setCatalogueEditorState} />}
            </section>}
            {activeTab === "discounts" && <section className="min-w-0 rounded-2xl border border-[#e8e1e5] bg-white p-3 shadow-sm sm:p-5"><DiscountManager discounts={discounts} onDiscountsChange={setDiscounts} products={products} onProductsChange={setProducts} /></section>}
            {activeTab === "messages" && <section className="min-w-0 rounded-2xl border border-[#e8e1e5] bg-white p-3 shadow-sm sm:p-5"><MessageManager key={inboxFilter} initialStatusFilter={inboxFilter} messages={messages} unavailable={inboxUnavailable} onMessagesChange={setMessages} /></section>}
            {activeTab === "insights" && <ShopInsightsPanel insights={insights} />}
          </div>
        </div>
      </div>
    </div>
  );
}
