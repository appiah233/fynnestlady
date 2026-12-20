import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/env";
import { checkoutSessionResponse, resolveCheckoutIdentity } from "@/server/commerce/checkout/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isClerkConfigured() && Boolean(process.env.CLERK_SECRET_KEY?.trim());
  const identity = await resolveCheckoutIdentity(
    configured ? () => auth({ acceptsToken: "session_token" }) : null,
  );
  return checkoutSessionResponse(identity);
}
