import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutSessionResponse, resolveCheckoutIdentity } from "../../../src/server/commerce/checkout/session.ts";

test("guest or incomplete Clerk identity cannot enter checkout", async () => {
  for (const session of [
    { isAuthenticated: false, userId: null, sessionId: null },
    { isAuthenticated: false, userId: "user_demo", sessionId: "sess_demo" },
    { isAuthenticated: true, userId: null, sessionId: "sess_demo" },
    { isAuthenticated: true, userId: "user_demo", sessionId: null },
  ]) {
    const result = checkoutSessionResponse(await resolveCheckoutIdentity(async () => session));
    assert.equal(result.status, 401);
    assert.equal(result.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await result.json(), { status: "sign_in_required" });
  }
});

test("checkout stays closed when Clerk is unconfigured or unavailable", async () => {
  for (const readSession of [null, async () => { throw new Error("Internal identity provider detail"); }]) {
    const result = checkoutSessionResponse(await resolveCheckoutIdentity(readSession));
    assert.equal(result.status, 503);
    assert.equal(result.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await result.json(), { status: "unavailable" });
  }
});

test("authenticated customer can check session readiness without IDs or a payment side effect", async () => {
  const identity = await resolveCheckoutIdentity(async () => ({
    isAuthenticated: true, userId: "user_demo", sessionId: "sess_demo",
  }));
  assert.deepEqual(identity, { kind: "authenticated", customerId: "user_demo" });
  const result = checkoutSessionResponse(identity);
  assert.equal(result.status, 200);
  assert.equal(result.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await result.json(), { status: "signed_in", paymentEnabled: false });
});
