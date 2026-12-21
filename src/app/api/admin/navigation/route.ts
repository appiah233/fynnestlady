import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin.server";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  const canManageShop = session.authorized && session.mode === "clerk";

  return NextResponse.json(
    { canManageShop },
    {
      status: canManageShop ? 200 : 403,
      headers: { "Cache-Control": "private, no-store" },
    },
  );
}
