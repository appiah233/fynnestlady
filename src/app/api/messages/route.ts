import { NextResponse } from "next/server";
import { validateMessageInput } from "@/lib/data/messages";
import { saveContactMessage } from "@/lib/data/contact-writer.server";
import {
  getTrustedClientIp,
  MAX_JSON_BODY_BYTES,
  readBoundedJson,
} from "@/lib/security/request-ip";
import { verifyTurnstileToken } from "@/lib/security/turnstile.server";

export async function POST(request: Request) {
  const parsed = await readBoundedJson(request, MAX_JSON_BODY_BYTES);
  if (!parsed.ok) {
    return NextResponse.json(
      {
        error: parsed.error,
        fieldErrors: { _form: parsed.error },
      },
      { status: parsed.status },
    );
  }
  const body = parsed.data;

  const rawBody =
    body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : {};
  const trustedIp = getTrustedClientIp(request.headers);
  const clientIp = trustedIp === "unknown" ? null : trustedIp;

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
    const id = await saveContactMessage(validation.data);
    return NextResponse.json(
      { message: { id } },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to save message at this time." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
