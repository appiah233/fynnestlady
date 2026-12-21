import { NextResponse } from "next/server";
import { normalizedCountry, parseShopSignal } from "@/lib/shop-insights";
import { trafficEnabled, writeShopSignal } from "@/lib/data/shop-insights.server";

export const runtime = "nodejs";

function status(code: number) {
  return new NextResponse(null, { status: code, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!trafficEnabled()) return status(404);
  const host = request.headers.get("host") ?? new URL(request.url).host;
  try {
    if (new URL(request.headers.get("origin") ?? "").host !== host) return status(403);
  } catch {
    return status(403);
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") return status(403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return status(415);
  const reader = request.body?.getReader();
  if (!reader) return status(400);
  let raw = "";
  let bytes = 0;
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      bytes += next.value.byteLength;
      if (bytes > 512) {
        await reader.cancel().catch(() => {});
        return status(413);
      }
      raw += decoder.decode(next.value, { stream: true });
    }
    raw += decoder.decode();
  } catch {
    return status(400);
  }
  let payload: unknown;
  try { payload = JSON.parse(raw); } catch { return status(400); }
  const signal = parseShopSignal(payload);
  if (!signal) return status(400);
  const country = process.env.VERCEL === "1" && process.env.SHOP_INSIGHTS_TRUST_VERCEL_GEO === "true"
    ? normalizedCountry(request.headers.get("x-vercel-ip-country")) : "ZZ";
  try {
    await writeShopSignal(signal, country);
    return status(204);
  } catch {
    return status(503);
  }
}
