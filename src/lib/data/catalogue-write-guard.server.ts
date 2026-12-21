import "server-only";

import { NextResponse } from "next/server";
import type { AdminSession } from "@/lib/auth/admin.server";
import { isSupabaseConfigured } from "@/lib/env";
import { durableCatalogueEnabled } from "./catalogue-durable.server";
import { allowsLocalCatalogueFixtureWrites } from "./catalogue-write-mode";

type AuthorizedSession = Extract<AdminSession, { authorized: true }>;

export function catalogueWriteMode(session: AuthorizedSession): "durable" | "fixture" | "disabled" {
  if (durableCatalogueEnabled()) {
    return session.mode === "clerk" ? "durable" : "disabled";
  }

  return allowsLocalCatalogueFixtureWrites({
    nodeEnv: process.env.NODE_ENV,
    vercel: process.env.VERCEL,
    mode: session.mode,
    usingSupabase: isSupabaseConfigured(),
  }) ? "fixture" : "disabled";
}

export function catalogueUnavailable() {
  return NextResponse.json(
    { error: "Catalogue storage is unavailable. Refresh to confirm the current state before retrying." },
    { status: 503, headers: { "Cache-Control": "private, no-store" } },
  );
}

export function catalogueSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  // Same-origin browser POST/PATCH/DELETE sends Origin; reject absent/cross-origin.
  return origin === new URL(request.url).origin;
}
