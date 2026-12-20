import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { getSecurityHeaders } from "../../src/lib/security/headers.ts";

test("Next config registers the shared browser policy once for all paths", () => {
  const source = readFileSync(new URL("../../next.config.ts", import.meta.url), "utf8");
  const file = ts.createSourceFile("next.config.ts", source, ts.ScriptTarget.Latest, true);
  const declaration = file.statements
    .filter(ts.isVariableStatement)
    .flatMap(({ declarationList }) => [...declarationList.declarations])
    .find(({ name }) => name.getText(file) === "nextConfig");
  assert.ok(declaration?.initializer && ts.isObjectLiteralExpression(declaration.initializer));
  const members = declaration.initializer.properties.filter(({ name }) => name?.getText(file) === "headers");
  assert.equal(members.length, 1);
  assert.match(members[0].getText(file), /source:\s*"\/:path\*"/);
  assert.match(members[0].getText(file), /headers:\s*getSecurityHeaders\(\)/);
  assert.match(source, /poweredByHeader:\s*false/);
});

test("shared browser policy preserves framing, Clerk and Turnstile rules", () => {
  const headers = new Headers();
  for (const { key, value } of getSecurityHeaders()) {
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
  const permissions = new Set(headers.get("permissions-policy")?.split(",").map((v) => v.trim()));
  for (const feature of ["camera", "microphone", "geolocation"]) {
    assert.ok(permissions.has(`${feature}=()`));
  }
  const policy = headers.get("content-security-policy");
  assert.match(policy, /connect-src[^;]*https:\/\/\*\.clerk\.accounts\.dev/);
  assert.match(policy, /frame-src[^;]*https:\/\/challenges\.cloudflare\.com/);
});
