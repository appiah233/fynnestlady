import "server-only";

import { NextResponse } from "next/server";
import type { AdminSession } from "@/lib/auth/admin.server";
import { isSupabaseConfigured } from "@/lib/env";
import { allowsLocalCatalogueFixtureWrites } from "./catalogue-write-mode";

type AuthorizedSession = Extract<AdminSession, { authorized: true }>;

export function requireLocalCatalogueFixtureWrite(
  session: AuthorizedSession,
): NextResponse | null {
  if (
    allowsLocalCatalogueFixtureWrites({
      nodeEnv: process.env.NODE_ENV,
      vercel: process.env.VERCEL,
      mode: session.mode,
      usingSupabase: isSupabaseConfigured(),
    })
  ) {
    return null;
  }

  return NextResponse.json(
    {
      error:
        "Catalogue editing and image uploads are not yet available on the hosted store. Your change was not saved.",
    },
    { status: 503, headers: { "Cache-Control": "private, no-store" } },
  );
}
