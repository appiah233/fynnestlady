import { Activity, Globe2, ShoppingBag, Wallet } from "lucide-react";
import { CHANNEL_LABELS, type InsightChannel, type InsightRow, type ShopInsights } from "@/lib/shop-insights";

const count = new Intl.NumberFormat("en-GH");
const gh = new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS", currencyDisplay: "symbol" });
const regions = new Intl.DisplayNames(["en-GH"], { type: "region" });
const sourceName = (id: string) => CHANNEL_LABELS[id as InsightChannel] ?? "Other / unknown";
const countryName = (id: string) => id === "ZZ" ? "Unknown" : regions.of(id) ?? id;

function Breakdown({ rows, title, names, state }: {
  rows?: InsightRow[]; title: string; names: (id: string) => string; state: ShopInsights["traffic"]["state"];
}) {
  const peak = Math.max(1, ...(rows ?? []).map((r) => r.visits));
  return (
    <div className="min-w-0 rounded-xl border border-[#e8e1e5] bg-[#faf8fa] p-4">
      <h3 className="text-sm font-semibold text-[#111111]">{title}</h3>
      {state !== "ready" ? <p className="mt-2 text-sm text-[#555555]">{state === "off" ? "Tracking is off." : "Couldn’t load traffic data."}</p>
        : !rows?.length ? <p className="mt-2 text-sm text-[#555555]">No opted-in visits recorded yet.</p>
        : (
          <ol className="mt-3 space-y-3">
            {rows.map((row) => (
              <li key={row.label} className="min-w-0">
                <div className="flex min-w-0 items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 break-words">{names(row.label)}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{count.format(row.visits)}</span>
                </div>
                <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#f3e8ef]">
                  <div className="h-full rounded-full bg-[#7c184a]" style={{ width: `${(row.visits / peak) * 100}%` }} />
                </div>
              </li>
            ))}
          </ol>
        )}
    </div>
  );
}

export function ShopInsightsPanel({ insights }: { insights: ShopInsights }) {
  const { traffic, sales } = insights;
  const trafficReady = traffic.state === "ready";
  const salesReady = sales.state === "ready";
  const trafficHint = traffic.state === "off" ? "Optional tracking is off." : "Traffic data is unavailable.";
  const cards = [
    { icon: Activity, title: "Visitors", value: trafficReady ? count.format(traffic.visitors) : "—", note: trafficReady ? "Unique opted-in browsers · last 7 days" : trafficHint },
    { icon: ShoppingBag, title: "Active carts", value: trafficReady ? count.format(traffic.activeCarts) : "—", note: trafficReady ? "Opted-in browsers with items · last 24 hours" : trafficHint },
    { icon: Wallet, title: "Verified sales", value: salesReady ? gh.format(sales.grossMinor / 100) : "—", note: salesReady ? `${count.format(sales.orders)} paid orders · gross · last 7 days` : sales.state === "off" ? "Payment reporting is off. No live checkout." : "Sales data is unavailable." },
  ];
  return (
    <section aria-labelledby="shop-insights" className="space-y-4 rounded-2xl border border-[#e8e1e5] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f3e8ef] text-[#7c184a]"><Globe2 className="h-5 w-5" aria-hidden="true" /></span>
        <div className="min-w-0">
          <h2 id="shop-insights" className="text-lg font-semibold tracking-tight text-[#111111]">Shop insights</h2>
          <p className="text-sm text-[#555555]">Private overview. Traffic counts opted-in browsers, not individual people.</p>
        </div>
      </div>
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map(({ icon: Icon, title, value, note }) => (
          <div key={title} className="min-w-0 rounded-xl border border-[#e8e1e5] bg-[#faf8fa] p-4">
            <dt className="flex items-center gap-2 text-sm font-semibold"><Icon className="h-4 w-4 text-[#7c184a]" aria-hidden="true" />{title}</dt>
            <dd>
              <p className="mt-2 break-words text-3xl font-semibold tracking-tight tabular-nums text-[#111111]">{value}</p>
              <p className="mt-1 text-sm text-[#555555]">{note}</p>
            </dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <Breakdown title="How visitors found the shop" rows={trafficReady ? traffic.sources : undefined} names={sourceName} state={traffic.state} />
        <Breakdown title="Visitor countries (estimated)" rows={trafficReady ? traffic.countries : undefined} names={countryName} state={traffic.state} />
      </div>
      <p className="text-xs leading-relaxed text-[#555555]">Visitor locations are estimates, not shipping addresses. Cart figures don’t identify shoppers or expose which items they added.</p>
    </section>
  );
}
