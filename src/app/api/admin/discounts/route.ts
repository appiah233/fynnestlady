import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin.server";
import { validateDiscountInput } from "@/lib/data/discounts";
import {
  createDiscount,
  listDiscounts,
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
  return null;
}

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const discounts = await listDiscounts();
  return NextResponse.json({ discounts }, { status: 200 });
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON payload.",
        fieldErrors: { _form: "Invalid JSON payload." },
      },
      { status: 400 }
    );
  }

  const validation = validateDiscountInput(body);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400 }
    );
  }

  try {
    const discount = await createDiscount(validation.data);
    return NextResponse.json({ discount }, { status: 201 });
  } catch (error) {
    if (error instanceof StoreValidationError) {
      return NextResponse.json(
        { error: error.message, fieldErrors: error.fieldErrors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Unable to create discount rule." },
      { status: 500 }
    );
  }
}
