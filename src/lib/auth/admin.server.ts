import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/env";

export type AdminSession =
  | {
      authorized: true;
      mode: "clerk" | "local-dev";
      userId: string;
      email?: string;
      name?: string;
    }
  | {
      authorized: false;
      mode: "clerk";
      reason: "unconfigured" | "unauthenticated" | "forbidden";
      userId?: string;
      email?: string;
    };

function parseCsvEnv(raw: string | undefined, lowerCase = false): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((entry) => {
        const trimmed = entry.trim();
        return lowerCase ? trimmed.toLowerCase() : trimmed;
      })
      .filter(Boolean)
  );
}

/**
 * Resolves whether the current request belongs to an authorized Fynnestlady admin.
 *
 * - Clerk is the sole authentication provider (ADR-006).
 * - When Clerk is configured (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY`),
 *   fails closed unless the signed-in Clerk user has `publicMetadata.role === "admin"`,
 *   is listed in `ADMIN_USER_IDS`, or has a verified email listed in `ADMIN_EMAILS`.
 * - When Clerk is NOT configured, permits a local-dev admin session only outside
 *   production; fails closed in production.
 */
export async function getAdminSession(): Promise<AdminSession> {
  const clerkSecret = process.env.CLERK_SECRET_KEY?.trim();
  const clerkReady = isClerkConfigured() && Boolean(clerkSecret);

  if (!clerkReady) {
    if (process.env.NODE_ENV !== "production") {
      return {
        authorized: true,
        mode: "local-dev",
        userId: "local-admin",
        email: "admin@fynnestlady.local",
        name: "Local Admin",
      };
    }

    return {
      authorized: false,
      mode: "clerk",
      reason: "unconfigured",
    };
  }

  try {
    const { userId } = await auth();
    if (!userId) {
      return {
        authorized: false,
        mode: "clerk",
        reason: "unauthenticated",
      };
    }

    const user = await currentUser();
    const role = (user?.publicMetadata as Record<string, unknown> | undefined)
      ?.role;
    const allowedIds = parseCsvEnv(process.env.ADMIN_USER_IDS, false);
    const allowedEmails = parseCsvEnv(process.env.ADMIN_EMAILS, true);

    const verifiedEmails = (user?.emailAddresses ?? [])
      .filter((item) => item.verification?.status === "verified")
      .map((item) => item.emailAddress?.trim().toLowerCase())
      .filter((email): email is string => Boolean(email));

    const isRoleAdmin = role === "admin";
    const isAllowedId = allowedIds.has(userId);
    const isAllowedEmail = verifiedEmails.some((email) => allowedEmails.has(email));

    const primaryEmail =
      user?.primaryEmailAddress?.emailAddress?.trim() ?? verifiedEmails[0];

    if (!isRoleAdmin && !isAllowedId && !isAllowedEmail) {
      return {
        authorized: false,
        mode: "clerk",
        reason: "forbidden",
        userId,
        ...(primaryEmail ? { email: primaryEmail } : {}),
      };
    }

    const fullName =
      [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
      undefined;

    return {
      authorized: true,
      mode: "clerk",
      userId,
      ...(primaryEmail ? { email: primaryEmail } : {}),
      ...(fullName ? { name: fullName } : {}),
    };
  } catch {
    return {
      authorized: false,
      mode: "clerk",
      reason: "unauthenticated",
    };
  }
}
