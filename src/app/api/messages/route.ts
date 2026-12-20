import { NextResponse } from "next/server";
import { validateMessageInput } from "@/lib/data/messages";
import {
  createCustomerMessage,
  StoreValidationError,
} from "@/lib/data/store.server";
import { verifyTurnstileToken } from "@/lib/security/turnstile.server";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: "Invalid JSON payload.",
        fieldErrors: { _form: "Invalid JSON payload." },
      },
      { status: 400 },
    );
  }

  const rawBody =
    body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : {};
  const clientIp =
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    null;

  const turnstileCheck = await verifyTurnstileToken({
    token: rawBody["cf-turnstile-response"],
    expectedAction: "contact",
    clientIp,
  });

  if (!turnstileCheck.ok) {
    return NextResponse.json(
      {
        error:
          "Bot verification failed. Please complete the security check and try again.",
      },
      { status: 403 },
    );
  }

  const validation = validateMessageInput(body);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400 },
    );
  }

  try {
    const message = await createCustomerMessage(validation.data);
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    if (error instanceof StoreValidationError) {
      return NextResponse.json(
        { error: error.message, fieldErrors: error.fieldErrors },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: "Unable to save message at this time." },
      { status: 500 },
    );
  }
}
