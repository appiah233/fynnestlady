import { getAdminSession } from "@/lib/auth/admin.server";
import { durableCatalogueEnabled, readCatalogueImage } from "@/lib/data/catalogue-durable.server";
import { CATALOGUE_UUID } from "@/lib/data/catalogue-images";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const hidden = () => new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  if (!durableCatalogueEnabled() || !CATALOGUE_UUID.test(id)) return hidden();
  try {
    let image = await readCatalogueImage(id);
    if (!image) {
      const session = await getAdminSession();
      if (session.authorized && session.mode === "clerk") image = await readCatalogueImage(id, session);
    }
    if (!image) return hidden();
    return new Response(image.blob, {
      headers: {
        "Content-Type": image.content_type,
        "Content-Length": String(image.byte_count),
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": image.is_public ? "public, max-age=60" : "private, no-store",
      },
    });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }
}
