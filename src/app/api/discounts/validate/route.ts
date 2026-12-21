import { NextResponse } from "next/server";
import {
  computeDiscountMinor,
  isDiscountExpired,
  normalizeDiscountCode,
} from "@/lib/data/discounts";
import { getDiscountByCode } from "@/lib/data/store.server";
import { MAX_JSON_BODY_BYTES, readBoundedJson } from "@/lib/security/request-ip";

export async function POST(request: Request) {
  const parsed = await readBoundedJson(request, MAX_JSON_BODY_BYTES);
  if (!parsed.ok) {
    return NextResponse.json(
      { valid: false, error: parsed.error },
      { status: parsed.status }
    );
  }
  const body = parsed.data;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { valid: false, error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const raw = body as Record<string, unknown>;
  const code =
    typeof raw.code === "string" ? normalizeDiscountCode(raw.code) : "";
  const subtotalMinor = raw.subtotalMinor;

  if (!code) {
    return NextResponse.json(
      { valid: false, error: "Please enter a promo code." },
      { status: 400 }
    );
  }

  if (
    typeof subtotalMinor !== "number" ||
    !Number.isFinite(subtotalMinor) ||
    !Number.isInteger(subtotalMinor) ||
    subtotalMinor < 0
  ) {
    return NextResponse.json(
      { valid: false, error: "Subtotal must be a non-negative integer in pesewas." },
      { status: 400 }
    );
  }

  const rule = await getDiscountByCode(code);
  if (!rule) {
    return NextResponse.json(
      { valid: false, error: "Promo code not found." },
      { status: 404 }
    );
  }

  if (!rule.active) {
    return NextResponse.json(
      { valid: false, error: "This promo code is currently inactive." },
      { status: 400 }
    );
  }

  if (isDiscountExpired(rule)) {
    return NextResponse.json(
      { valid: false, error: "This promo code has expired." },
      { status: 400 }
    );
  }

  if (
    rule.minSubtotalMinor !== undefined &&
    subtotalMinor < rule.minSubtotalMinor
  ) {
    const minGhs = (rule.minSubtotalMinor / 100).toFixed(2);
    return NextResponse.json(
      {
        valid: false,
        error: `Minimum order of GH₵${minGhs} required for ${rule.code}.`,
      },
      { status: 400 }
    );
  }

  const discountMinor = computeDiscountMinor(rule, subtotalMinor);

  return NextResponse.json(
    {
      valid: true,
      discount: {
        id: rule.id,
        code: rule.code,
        title: rule.title,
        type: rule.type,
        value: rule.value,
        discountMinor,
      },
    },
    { status: 200 }
  );
}
