type CheckoutSession = {
  isAuthenticated: boolean;
  userId: string | null;
  sessionId: string | null;
};

type CheckoutIdentity =
  | { kind: "authenticated"; customerId: string }
  | { kind: "sign_in_required" }
  | { kind: "unavailable" };

// Accept only the result of the server identity provider, never IDs from a request body.
export async function resolveCheckoutIdentity(
  readSession: (() => Promise<CheckoutSession>) | null,
): Promise<CheckoutIdentity> {
  if (!readSession) return { kind: "unavailable" };
  try {
    const identity = await readSession();
    if (identity.isAuthenticated !== true || !identity.userId?.trim() || !identity.sessionId?.trim()) {
      return { kind: "sign_in_required" };
    }
    return { kind: "authenticated", customerId: identity.userId };
  } catch {
    return { kind: "unavailable" };
  }
}

export function checkoutSessionResponse(identity: CheckoutIdentity): Response {
  const options = { headers: { "Cache-Control": "private, no-store" } };
  switch (identity.kind) {
    case "authenticated":
      // Readiness for identity is not authorization to create an order or charge a customer.
      return Response.json({ status: "signed_in", paymentEnabled: false }, options);
    case "sign_in_required":
      return Response.json({ status: "sign_in_required" }, { ...options, status: 401 });
    case "unavailable":
      return Response.json({ status: "unavailable" }, { ...options, status: 503 });
  }
}
