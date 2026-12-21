import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { afterEach, test } from "node:test";
import { platformSafetyViolations } from "../../scripts/bot-core.mjs";
import {
  getTrustedClientIp,
  isContentLengthTooLarge,
  MAX_JSON_BODY_BYTES,
  readBoundedJson,
} from "../../src/lib/security/request-ip.ts";

const ROOT = process.cwd();
const originalTrustCf = process.env.TRUST_CLOUDFLARE_PROXY;

afterEach(() => {
  if (originalTrustCf === undefined) delete process.env.TRUST_CLOUDFLARE_PROXY;
  else process.env.TRUST_CLOUDFLARE_PROXY = originalTrustCf;
});

test("getTrustedClientIp ignores spoofed cf-connecting-ip when not behind Cloudflare proxy", () => {
  delete process.env.TRUST_CLOUDFLARE_PROXY;
  const headers = new Headers({
    "cf-connecting-ip": "198.51.100.99",
    "x-vercel-forwarded-for": "203.0.113.10, 10.0.0.1",
  });
  assert.equal(getTrustedClientIp(headers), "203.0.113.10");

  // Falls back to rightmost x-forwarded-for hop when Vercel header is absent
  const xffHeaders = new Headers({
    "cf-connecting-ip": "198.51.100.99",
    "x-forwarded-for": "192.0.2.1, 203.0.113.42",
  });
  assert.equal(getTrustedClientIp(xffHeaders), "203.0.113.42");
});

test("getTrustedClientIp honors cf-connecting-ip only when TRUST_CLOUDFLARE_PROXY=true", () => {
  process.env.TRUST_CLOUDFLARE_PROXY = "true";
  const headers = new Headers({
    "cf-connecting-ip": "198.51.100.77",
    "x-vercel-forwarded-for": "203.0.113.10",
  });
  assert.equal(getTrustedClientIp(headers), "198.51.100.77");
});

test("readBoundedJson enforces 16 KB cap on both Content-Length and chunked bodies", async () => {
  assert.equal(
    isContentLengthTooLarge(new Headers({ "content-length": String(MAX_JSON_BODY_BYTES + 1) })),
    true,
  );
  assert.equal(
    isContentLengthTooLarge(new Headers({ "content-length": String(MAX_JSON_BODY_BYTES) })),
    false,
  );

  // Oversized body without Content-Length (chunked transfer simulation)
  const oversized = JSON.stringify({ data: "a".repeat(MAX_JSON_BODY_BYTES + 100) });
  const tooLargeReq = new Request("https://fynnestlady.vercel.app/api/messages", {
    method: "POST",
    body: oversized,
  });
  const tooLargeRes = await readBoundedJson(tooLargeReq);
  assert.equal(tooLargeRes.ok, false);
  if (!tooLargeRes.ok) assert.equal(tooLargeRes.status, 413);

  // Invalid JSON returns 400
  const badJsonReq = new Request("https://fynnestlady.vercel.app/api/messages", {
    method: "POST",
    body: "{not-json",
  });
  const badJsonRes = await readBoundedJson(badJsonReq);
  assert.equal(badJsonRes.ok, false);
  if (!badJsonRes.ok) assert.equal(badJsonRes.status, 400);

  // Valid JSON succeeds
  const okReq = new Request("https://fynnestlady.vercel.app/api/discounts/validate", {
    method: "POST",
    body: JSON.stringify({ code: "FYNNEST10", subtotalMinor: 40000 }),
  });
  const okRes = await readBoundedJson(okReq);
  assert.equal(okRes.ok, true);
});

test("bounded JSON stops reading a small synthetic stream at the byte limit", async () => {
  const encoder = new TextEncoder();
  const chunks = ['{"a":', '"abcdef', '"}'].map((item) => encoder.encode(item));
  let reads = 0;
  let cancelled = false;
  const stream = new ReadableStream({
    pull(controller) {
      if (reads < chunks.length) controller.enqueue(chunks[reads++]);
      else controller.close();
    },
    cancel() { cancelled = true; },
  }, { highWaterMark: 0 });

  const request = new Request("https://shop.example.invalid/api/messages", {
    method: "POST", body: stream, duplex: "half",
  });
  assert.deepEqual(await readBoundedJson(request, 8), {
    ok: false, status: 413, error: "Request payload exceeds the maximum allowed size.",
  });
  assert.equal(reads, 2);
  assert.equal(cancelled, true);
  assert.equal(stream.locked, false);
});

test("bounded JSON preserves valid multibyte data split across chunks at the exact byte cap", async () => {
  const wire = new TextEncoder().encode('{"name":"Éwe 🌱"}');
  let cursor = 0;
  const stream = new ReadableStream({
    pull(controller) {
      if (cursor === wire.byteLength) controller.close();
      else controller.enqueue(wire.subarray(cursor, ++cursor));
    },
  }, { highWaterMark: 0 });

  const request = new Request("https://shop.example.invalid/api/messages", {
    method: "POST", body: stream, duplex: "half",
  });
  assert.deepEqual(await readBoundedJson(request, wire.byteLength), {
    ok: true, data: { name: "Éwe 🌱" },
  });
  assert.equal(stream.locked, false);
});

test("middleware and public storefront pages enforce DDoS hardening invariants", () => {
  const middlewarePath = path.join(ROOT, "src/middleware.ts");
  const middlewareSrc = fs.readFileSync(middlewarePath, "utf8");
  assert.equal(platformSafetyViolations("src/middleware.ts", middlewareSrc).length, 0);
  assert.match(middlewareSrc, /getTrustedClientIp/);
  assert.match(middlewareSrc, /\/api\/checkout\/session/);
  assert.match(middlewareSrc, /api-default/);
  assert.match(middlewareSrc, /isContentLengthTooLarge/);

  const homeSrc = fs.readFileSync(path.join(ROOT, "src/app/page.tsx"), "utf8");
  const pdpSrc = fs.readFileSync(path.join(ROOT, "src/app/shop/[slug]/page.tsx"), "utf8");
  assert.match(homeSrc, /export const revalidate = 60;/);
  assert.match(pdpSrc, /export const revalidate = 60;/);
  assert.doesNotMatch(homeSrc, /force-dynamic/);
  assert.doesNotMatch(pdpSrc, /force-dynamic/);
});
