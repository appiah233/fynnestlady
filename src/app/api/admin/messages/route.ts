import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin.server";
import { isMessageStatus } from "@/lib/data/messages";
import { listCustomerMessages } from "@/lib/data/store.server";

export async function GET(request: Request) {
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

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status")?.trim();

  if (statusParam && statusParam !== "all") {
    if (!isMessageStatus(statusParam)) {
      return NextResponse.json(
        { error: "Invalid message status filter." },
        { status: 400 }
      );
    }
    const messages = await listCustomerMessages(statusParam);
    return NextResponse.json({ messages }, { status: 200 });
  }

  const messages = await listCustomerMessages();
  return NextResponse.json({ messages }, { status: 200 });
}
