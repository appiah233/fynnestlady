import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin.server";
import { catalogueSameOrigin, catalogueUnavailable, catalogueWriteMode } from "@/lib/data/catalogue-write-guard.server";
import { CatalogueUnavailable, createDurableProduct, durableCatalogueEnabled, listDurableProducts } from "@/lib/data/catalogue-durable.server";
import { invalidateCatalogueCache } from "@/lib/data/products.server";
import {
  createManagedProduct,
  listManagedProducts,
  StoreValidationError,
} from "@/lib/data/store.server";

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session.authorized) {
    const status = session.reason === "unauthenticated" ? 401 : 403;
    return NextResponse.json(
      {
        error:
          status === 401
            ? "Authentication required."
            : "Admin access required.",
      },
      { status }
    );
  }
  return session;
}

function safeRevalidate(paths: string[]) {
  for (const target of paths) {
    try {
      revalidatePath(target);
    } catch {
      // No-op when invoked outside Next.js request context (e.g. unit tests).
    }
  }
}

export async function GET() {
  const session = await requireAdmin();
  if (session instanceof Response) return session;
  try {
    const products = durableCatalogueEnabled()
      ? session.mode === "clerk" ? await listDurableProducts() : null
      : await listManagedProducts();
    return products ? NextResponse.json({ products }, {
      headers: { "Cache-Control": "private, no-store" },
    }) : catalogueUnavailable();
  } catch {
    return catalogueUnavailable();
  }
}

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (session instanceof Response) return session;
  const mode = catalogueWriteMode(session);
  if (mode === "disabled") return catalogueUnavailable();
  if (mode === "durable" && !catalogueSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-origin catalogue write denied." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  try {
    const product = await (mode === "durable" ? createDurableProduct : createManagedProduct)(body);
    invalidateCatalogueCache();
    safeRevalidate(["/", "/shop", "/admin", `/shop/${product.slug}`]);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (error instanceof CatalogueUnavailable) return catalogueUnavailable();
    if (error instanceof StoreValidationError) {
      return NextResponse.json(
        { error: error.message, fieldErrors: error.fieldErrors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Unable to create product listing." },
      { status: 500 }
    );
  }
}
