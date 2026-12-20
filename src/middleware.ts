import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { isClerkConfigured } from "@/lib/env";
import { getSecurityHeaders } from "@/lib/security/headers";

const handleClerk = clerkMiddleware();

type RateLimitBucket = {
  count: number;
  resetAt: number;
};

const rateLimitStore = new Map<string, RateLimitBucket>();

function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  // Prune expired buckets occasionally to keep memory bounded
  if (rateLimitStore.size > 2000) {
    for (const [k, v] of rateLimitStore) {
      if (v.resetAt <= now) rateLimitStore.delete(k);
    }
  }
  const existing = rateLimitStore.get(key);
  if (!existing || existing.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(request: NextRequest): string {
  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const xff = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (xff) return xff;
  return "unknown";
}

function applySecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const { key, value } of getSecurityHeaders()) {
    if (!headers.has(key)) {
      headers.set(key, value);
    }
  }
  return new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function checkSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-browser or same-origin server call
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = (
      request.headers.get("host") || request.nextUrl.host
    ).toLowerCase();
    return originHost === requestHost;
  } catch {
    return false;
  }
}

export default async function middleware(
  request: NextRequest,
  event: NextFetchEvent,
) {
  const pathname = request.nextUrl.pathname;
  const method = request.method.toUpperCase();

  // 1. Same-origin CSRF guard for mutating API routes
  if (
    pathname.startsWith("/api/") &&
    ["POST", "PUT", "PATCH", "DELETE"].includes(method) &&
    !checkSameOrigin(request)
  ) {
    return applySecurityHeaders(
      NextResponse.json(
        { error: "Cross-origin request rejected." },
        { status: 403 },
      ),
    );
  }

  // 2. Sliding-window edge rate limiting on public & admin API endpoints
  if (pathname.startsWith("/api/")) {
    const ip = getClientIp(request);
    let limit = 0;
    let windowMs = 0;
    let scope = "";

    if (pathname === "/api/messages" && method === "POST") {
      limit = 10;
      windowMs = 10 * 60_000;
      scope = "messages";
    } else if (pathname === "/api/discounts/validate" && method === "POST") {
      limit = 30;
      windowMs = 10 * 60_000;
      scope = "discounts";
    } else if (pathname.startsWith("/api/admin/")) {
      limit = 120;
      windowMs = 5 * 60_000;
      scope = "admin";
    }

    if (limit > 0) {
      const verdict = checkRateLimit(`${scope}:${ip}`, limit, windowMs);
      if (!verdict.allowed) {
        return applySecurityHeaders(
          NextResponse.json(
            { error: "Too many requests. Please try again shortly." },
            {
              status: 429,
              headers: { "Retry-After": String(verdict.retryAfterSec) },
            },
          ),
        );
      }
    }
  }

  // 3. Clerk auth middleware (when configured) + security headers
  if (!isClerkConfigured() || !process.env.CLERK_SECRET_KEY) {
    return applySecurityHeaders(NextResponse.next());
  }

  const clerkResponse = await handleClerk(request, event);
  if (clerkResponse instanceof Response) {
    return applySecurityHeaders(clerkResponse);
  }
  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/__clerk/:path*",
    "/(api|trpc)(.*)",
  ],
};
