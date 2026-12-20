import "server-only";

export interface TurnstileVerificationResult {
  ok: boolean;
  reason?: string;
}

/**
 * Canonical server-side Cloudflare Turnstile Siteverify check.
 * Fails closed whenever TURNSTILE_SECRET is configured (or in production).
 */
export async function verifyTurnstileToken({
  token,
  expectedAction,
  clientIp,
}: {
  token: unknown;
  expectedAction: string;
  clientIp?: string | null;
}): Promise<TurnstileVerificationResult> {
  const secret = process.env.TURNSTILE_SECRET?.trim();

  if (!secret) {
    // Allow local dev testing when Turnstile secret is not configured.
    if (process.env.NODE_ENV !== "production") {
      return { ok: true };
    }
    return { ok: false, reason: "turnstile-unconfigured" };
  }

  const expectedHostnames = new Set(
    (process.env.TURNSTILE_HOSTNAMES ?? "")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean),
  );

  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > 2048 ||
    expectedHostnames.size === 0
  ) {
    return { ok: false, reason: "invalid-token-or-hostnames" };
  }

  const params = new URLSearchParams({
    secret,
    response: token,
  });
  if (clientIp) {
    params.set("remoteip", clientIp);
  }

  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        signal: AbortSignal.timeout(10_000),
        body: params,
      },
    );

    if (!response.ok) {
      return { ok: false, reason: `siteverify-http-${response.status}` };
    }

    const result = (await response.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
    };

    const returnedHostname = (result.hostname ?? "").trim().toLowerCase();
    if (
      result.success !== true ||
      result.action !== expectedAction ||
      !expectedHostnames.has(returnedHostname)
    ) {
      return { ok: false, reason: "siteverify-mismatch" };
    }

    return { ok: true };
  } catch {
    return { ok: false, reason: "siteverify-network-error" };
  }
}
