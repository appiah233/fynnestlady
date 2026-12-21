import "server-only";

import { Pool } from "pg";
import type { ShopInsights, ShopSignal } from "@/lib/shop-insights";

let reader: Pool | undefined;
let writer: Pool | undefined;

function openPool(raw: string) {
  const url = new URL(raw);
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || !url.username || !url.password || url.pathname.length < 2) {
    throw new Error("Insights database is not configured");
  }
  const pool = new Pool({
    host: url.hostname, port: url.port ? Number(url.port) : 5432,
    database: decodeURIComponent(url.pathname.slice(1)),
    user: decodeURIComponent(url.username), password: decodeURIComponent(url.password),
    ssl: { rejectUnauthorized: true }, max: 2,
    connectionTimeoutMillis: 2_500, idleTimeoutMillis: 10_000, statement_timeout: 3_000, query_timeout: 3_500,
  });
  pool.on("error", () => {});
  return pool;
}

export function trafficEnabled() {
  return process.env.NEXT_PUBLIC_SHOP_INSIGHTS_ENABLED === "true" &&
    Boolean(process.env.SHOP_INSIGHTS_CAPTURE_DATABASE_URL);
}

async function checkScope(pool: Pool, role: "fynnest_insights_reader" | "fynnest_insights_writer") {
  const { rows } = await pool.query<{ scoped: boolean }>(
    "select shop_insights.is_scoped($1::name) as scoped", [role],
  );
  if (rows[0]?.scoped !== true) throw new Error("Insights role is not scoped");
}

export async function writeShopSignal(signal: ShopSignal, country: string) {
  writer ??= openPool(process.env.SHOP_INSIGHTS_CAPTURE_DATABASE_URL ?? "");
  await checkScope(writer, "fynnest_insights_writer");
  if (signal.kind === "forget") {
    await writer.query("select shop_insights.forget_browser($1::uuid)", [signal.id]);
  } else {
    await writer.query("select shop_insights.record_browser($1::uuid,$2,$3,$4,$5::bigint)",
      [signal.id, signal.source, country, signal.hasCart, signal.observedAt]);
  }
}

export async function readShopInsights(): Promise<ShopInsights> {
  const trafficRequested = process.env.NEXT_PUBLIC_SHOP_INSIGHTS_ENABLED === "true";
  const traffic = trafficEnabled();
  const sales = process.env.SHOP_INSIGHTS_SALES_ENABLED === "true";
  const missing: ShopInsights = {
    traffic: { state: trafficRequested ? "unavailable" : "off" },
    sales: { state: sales ? "unavailable" : "off" },
  };
  if (!traffic && !sales) return missing;
  try {
    reader ??= openPool(process.env.SHOP_INSIGHTS_READ_DATABASE_URL ?? "");
    await checkScope(reader, "fynnest_insights_reader");
  } catch {
    return missing;
  }
  const pool = reader;
  const [t, s] = await Promise.all([
    traffic ? pool.query<{ report: Omit<Extract<ShopInsights["traffic"], { state: "ready" }>, "state"> }>(
      "select shop_insights.traffic_summary() as report",
    ).then((r): ShopInsights["traffic"] => r.rows[0]?.report ? { state: "ready", ...r.rows[0].report } : missing.traffic).catch(() => missing.traffic) : missing.traffic,
    sales ? pool.query<{ report: Omit<Extract<ShopInsights["sales"], { state: "ready" }>, "state"> }>(
      "select shop_insights.sales_summary() as report",
    ).then((r): ShopInsights["sales"] => r.rows[0]?.report ? { state: "ready", ...r.rows[0].report } : missing.sales).catch(() => missing.sales) : missing.sales,
  ]);
  return { traffic: t, sales: s };
}
