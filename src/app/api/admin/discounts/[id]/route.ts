import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin.server";
import {
  deleteDiscount,
  StoreValidationError,
  updateDiscount,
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
    const discount = await updateDiscount(id, body);
    if (!discount) {
      return NextResponse.json(
        { error: "Discount not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ discount }, { status: 200 });
  } catch (error) {
    if (error instanceof StoreValidationError) {
      return NextResponse.json(
        { error: error.message, fieldErrors: error.fieldErrors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Unable to update discount." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const { id } = await context.params;
  const deleted = await deleteDiscount(id);
  if (!deleted) {
    return NextResponse.json(
      { error: "Discount not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ deleted: true, id }, { status: 200 });
}
