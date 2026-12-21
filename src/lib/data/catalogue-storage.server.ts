import "server-only";

import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import type { AdminSession } from "@/lib/auth/admin.server";
import { publicSupabaseConfig } from "@/lib/env";

type ClerkAdmin = Extract<AdminSession, { authorized: true }>;
const BUCKET = "catalogue-images";

export function catalogueStorageOrigin(): string {
  const url = new URL(publicSupabaseConfig().url);
  if (url.pathname !== "/" || url.search || url.hash || url.username || url.password) {
    throw new Error("Catalogue Storage requires a project origin");
  }
  return url.origin;
}

export function catalogueObjectKey(id: string): string {
  return "products/" + id.toLowerCase();
}

async function client(admin?: ClerkAdmin) {
  let token: string | undefined;
  if (admin) {
    if (admin.mode !== "clerk") throw new Error("Clerk session required");
    const requestAuth = await auth();
    if (requestAuth.userId !== admin.userId) throw new Error("Clerk session mismatch");
    token = await requestAuth.getToken() ?? undefined;
    if (!token) throw new Error("Clerk session token unavailable");
  }
  const { url, publishableKey } = publicSupabaseConfig();
  return createClient(url, publishableKey, {
    ...(token ? { accessToken: async () => token } : {}),
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (request, init) => {
        const headers = new Headers(init?.headers);
        if (!token && publishableKey.startsWith("sb_publishable_") &&
          headers.get("authorization") === `Bearer ${publishableKey}`) {
          // Opaque public API keys belong in apikey, not the JWT header.
          headers.delete("authorization");
        }
        return fetch(request, { ...init, headers, cache: "no-store" });
      },
    },
  }).storage.from(BUCKET);
}

export async function uploadCatalogueObject(
  admin: ClerkAdmin,
  key: string,
  type: string,
  content: Buffer,
) {
  const { error } = await (await client(admin)).upload(key, new Uint8Array(content), {
    contentType: type,
    cacheControl: "0",
    upsert: false,
  });
  if (error) throw new Error("Catalogue media upload failed");
}

export async function downloadCatalogueObject(key: string, admin?: ClerkAdmin): Promise<Blob> {
  const { data, error } = await (await client(admin)).download(key);
  if (error || !data) throw new Error("Catalogue media is unavailable");
  return data;
}
