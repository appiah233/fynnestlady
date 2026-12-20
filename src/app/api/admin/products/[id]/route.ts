import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin.server";
import { invalidateCatalogueCache } from "@/lib/data/products.server";
import {
  deleteManagedProduct,
  getManagedProductById,
  StoreValidationError,
  updateManagedProduct,
} from "@/lib/data/store.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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
  return null;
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

export async function PATCH(request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await context.params;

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
    const previous = await getManagedProductById(id);
    const product = await updateManagedProduct(id, body);
    if (!product) {
      return NextResponse.json(
        { error: "Product not found." },
        { status: 404 }
      );
    }

    invalidateCatalogueCache();
    const paths = ["/", "/shop", "/admin", `/shop/${product.slug}`];
    if (previous && previous.slug !== product.slug) {
      paths.push(`/shop/${previous.slug}`);
    }
    safeRevalidate(paths);

    return NextResponse.json({ product }, { status: 200 });
  } catch (error) {
    if (error instanceof StoreValidationError) {
      return NextResponse.json(
        { error: error.message, fieldErrors: error.fieldErrors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Unable to update product listing." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  const previous = await getManagedProductById(id);
  const deleted = await deleteManagedProduct(id);
  if (!deleted) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  invalidateCatalogueCache();
  const paths = ["/", "/shop", "/admin"];
  if (previous) {
    paths.push(`/shop/${previous.slug}`);
  }
  safeRevalidate(paths);

  return NextResponse.json({ deleted: true, id }, { status: 200 });
}
