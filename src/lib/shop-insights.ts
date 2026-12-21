export const INSIGHT_CHANNELS = ["direct", "search", "social", "referral"] as const;
export type InsightChannel = (typeof INSIGHT_CHANNELS)[number];
export const CHANNEL_LABELS: Record<InsightChannel, string> = {
  direct: "Direct / no referrer", search: "Search", social: "Social", referral: "Other referrals",
};
export type InsightRow = { label: string; visits: number };
export type ShopInsights = {
  traffic: { state: "off" | "unavailable" } | {
    state: "ready"; visitors: number; activeCarts: number;
    sources: InsightRow[]; countries: InsightRow[];
  };
  sales: { state: "off" | "unavailable" } | { state: "ready"; orders: number; grossMinor: number };
};

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function classifySource(referrer: string, currentHost: string): InsightChannel {
  if (!referrer) return "direct";
  let host: string;
  try {
    const url = new URL(referrer);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "direct";
    host = url.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "direct";
  }
  if (host === currentHost.toLowerCase().replace(/^www\./, "")) return "direct";
  const belongs = (hosts: string[]) => hosts.some((d) => host === d || host.endsWith("." + d));
  if (belongs(["google.com", "google.com.gh", "bing.com", "search.yahoo.com", "duckduckgo.com", "ecosia.org", "baidu.com"])) return "search";
  if (belongs(["facebook.com", "instagram.com", "tiktok.com", "linkedin.com", "x.com", "t.co", "twitter.com", "pinterest.com", "youtube.com", "whatsapp.com", "wa.me"])) return "social";
  return "referral";
}

export type ShopSignal =
  | { kind: "record"; id: string; source: InsightChannel; hasCart: boolean; observedAt: number }
  | { kind: "forget"; id: string };

export function parseShopSignal(value: unknown, now = Date.now()): ShopSignal | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const p = value as Record<string, unknown>;
  if (typeof p.id !== "string" || !uuid.test(p.id)) return null;
  if (p.kind === "forget" && Object.keys(p).length === 2) return { kind: "forget", id: p.id };
  if (
    p.kind !== "record" || Object.keys(p).length !== 5 ||
    !INSIGHT_CHANNELS.includes(p.source as InsightChannel) || typeof p.hasCart !== "boolean" ||
    typeof p.observedAt !== "number" || !Number.isSafeInteger(p.observedAt) ||
    p.observedAt < now - 120_000 || p.observedAt > now + 30_000
  ) return null;
  return { kind: "record", id: p.id, source: p.source as InsightChannel, hasCart: p.hasCart, observedAt: p.observedAt };
}

export function normalizedCountry(raw: string | null): string {
  return raw && /^[A-Z]{2}$/.test(raw) && raw !== "XX" && raw !== "ZZ" ? raw : "ZZ";
}
