export const MAX_JSON_BODY_BYTES = 16 * 1024; // 16 KB cap for JSON API endpoints

const SAFE_IP_PATTERN = /^[0-9a-fA-F:.]{3,64}$/;

function sanitizeIp(candidate: string | null | undefined): string | null {
  if (!candidate) return null;
  const trimmed = candidate.trim();
  if (!SAFE_IP_PATTERN.test(trimmed)) return null;
  return trimmed;
}

/**
 * Extracts a trusted client IP address for rate limiting and bot verification.
 *
 * - Only trusts `cf-connecting-ip` when `TRUST_CLOUDFLARE_PROXY === "true"` so
 *   callers hitting Vercel directly cannot spoof random Cloudflare IP headers.
 * - Prefers Vercel's platform-injected `x-vercel-forwarded-for`, then `x-real-ip`,
 *   then `x-forwarded-for`.
 */
export function getTrustedClientIp(headers: Headers): string {
  if (process.env.TRUST_CLOUDFLARE_PROXY === "true") {
    const cfIp = sanitizeIp(headers.get("cf-connecting-ip"));
    if (cfIp) return cfIp;
  }

  const vercelIp = sanitizeIp(
    headers.get("x-vercel-forwarded-for")?.split(",")[0],
  );
  if (vercelIp) return vercelIp;

  const realIp = sanitizeIp(headers.get("x-real-ip"));
  if (realIp) return realIp;

  const xffParts = (headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((part) => sanitizeIp(part))
    .filter((part): part is string => part !== null);
  if (xffParts.length > 0) {
    return xffParts[xffParts.length - 1];
  }

  return "unknown";
}

export function isContentLengthTooLarge(
  headers: Headers,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): boolean {
  const raw = headers.get("content-length")?.trim();
  if (!raw) return false;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return true;
  return parsed > maxBytes;
}

export type BoundedJsonResult =
  | { ok: true; data: unknown }
  | { ok: false; status: 400 | 413; error: string };

/**
 * Reads and parses a JSON request body while enforcing a strict byte cap on both
 * the declared `Content-Length` header and the actual streamed body (preventing
 * chunked-transfer memory/CPU amplification).
 */
export async function readBoundedJson(
  request: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES,
): Promise<BoundedJsonResult> {
  if (isContentLengthTooLarge(request.headers, maxBytes)) {
    return {
      ok: false,
      status: 413,
      error: "Request payload exceeds the maximum allowed size.",
    };
  }

  let text = "";
  let bytes = 0;
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  const decoder = new TextDecoder();

  try {
    if (request.bodyUsed) throw new Error("Request body is already used");
    reader = request.body?.getReader();
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > maxBytes) {
          void reader.cancel().catch(() => {});
          return {
            ok: false,
            status: 413,
            error: "Request payload exceeds the maximum allowed size.",
          };
        }
        text += decoder.decode(value, { stream: true });
      }
      text += decoder.decode();
    }
  } catch {
    return { ok: false, status: 400, error: "Unable to read request body." };
  } finally {
    reader?.releaseLock();
  }

  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON payload." };
  }
}
