import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin.server";
import { deleteInboxMessage, updateInboxMessage } from "@/lib/data/customer-inbox.server";
import { isInboxMessageId, validateMessageUpdate } from "@/lib/data/messages";

type RouteContext = {
  params: Promise<{ id: string }>;
};

const headers = { "Cache-Control": "private, no-store" };

function result(body: Record<string, unknown>, status: number) {
  return NextResponse.json(body, { status, headers });
}

async function requireAdmin() {
  const session = await getAdminSession();
  if (!session.authorized) {
    const status = session.reason === "unauthenticated" ? 401 : 403;
    return result({ error: status === 401 ? "Authentication required." : "Admin access required." }, status);
  }
  if (session.mode !== "clerk") return result({ error: "Customer inbox unavailable." }, 503);
  return session;
}

export async function PATCH(request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await context.params;
  if (!isInboxMessageId(id)) return result({ error: "Message not found." }, 404);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return result({ error: "Invalid JSON payload." }, 400);
  }

  const patch = validateMessageUpdate(body);
  if (!patch.ok) return result({ error: patch.error, fieldErrors: patch.fieldErrors }, 400);

  try {
    const updated = await updateInboxMessage(admin, id, patch.data);
    return updated
      ? result({ message: updated }, 200)
      : result({ error: "Message not found." }, 404);
  } catch {
    return result({ error: "Unable to update message." }, 503);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await context.params;
  if (!isInboxMessageId(id)) return result({ error: "Message not found." }, 404);

  try {
    const deleted = await deleteInboxMessage(admin, id);
    return deleted
      ? result({ deleted: true, id }, 200)
      : result({ error: "Message not found." }, 404);
  } catch {
    return result({ error: "Unable to delete message." }, 503);
  }
}
