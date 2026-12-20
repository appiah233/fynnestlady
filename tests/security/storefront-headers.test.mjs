import assert from "node:assert/strict";
import { test } from "node:test";
import config from "../../next.config.ts";

test("storefront config applies restrictive browser headers to all paths", async () => {
  const rules = await config.headers();
  const rule = rules.find(({ source }) => source === "/:path*");
  assert.ok(rule);
  const headers = new Headers();
  for (const { key, value } of rule.headers) {
    assert.equal(headers.has(key), false, `duplicate response header: ${key}`);
    headers.set(key, value);
  }
  const directives = new Set(headers.get("content-security-policy")?.split(";").map((v) => v.trim()));
  assert.ok(directives.has("frame-ancestors 'none'"));
  assert.ok(directives.has("object-src 'none'"));
  assert.ok(directives.has("base-uri 'self'"));
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.equal(headers.get("permissions-policy"), "camera=(), microphone=(), geolocation=()");
  assert.equal(config.poweredByHeader, false);
});
