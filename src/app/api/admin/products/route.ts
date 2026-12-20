import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin.server";
import { requireLocalCatalogueFixtureWrite } from "@/lib/data/catalogue-write-guard.server";
import { invalidateCatalogueCache } from "@/lib/data/products.server";
import {
  createManagedProduct,
  listManagedProducts,
  StoreValidationError,
} from "@/lib/data/store.server";

async function requireAdmin(write = false) {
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
  return write ? requireLocalCatalogueFixtureWrite(session) : null;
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
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const products = await listManagedProducts();
  return NextResponse.json({ products }, { status: 200 });
}

export async function POST(request: Request) {
  const blocked = await requireAdmin(true);
  if (blocked) return blocked;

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
    const product = await createManagedProduct(body);
    invalidateCatalogueCache();
    safeRevalidate(["/", "/shop", "/admin", `/shop/${product.slug}`]);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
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
