import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin.server";
import { isMessageStatus } from "@/lib/data/messages";
import { listInboxMessages } from "@/lib/data/customer-inbox.server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session.authorized) {
    const status = session.reason === "unauthenticated" ? 401 : 403;
    return NextResponse.json(
      { error: status === 401 ? "Authentication required." : "Admin access required." },
      { status, headers },
    );
  }
  if (session.mode !== "clerk") {
    return NextResponse.json({ error: "Customer inbox unavailable." }, { status: 503, headers });
  }

  const statusParam = new URL(request.url).searchParams.get("status")?.trim();
  const filter = statusParam && statusParam !== "all" ? statusParam : undefined;
  if (filter !== undefined && !isMessageStatus(filter)) {
    return NextResponse.json({ error: "Invalid message status filter." }, { status: 400, headers });
  }

  try {
    const messages = await listInboxMessages(session, filter);
    return NextResponse.json({ messages }, { status: 200, headers });
  } catch {
    return NextResponse.json({ error: "Customer inbox unavailable." }, { status: 503, headers });
  }
}
