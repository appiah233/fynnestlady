import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { classifySource, normalizedCountry, parseShopSignal } from "../src/lib/shop-insights.ts";

test("referrals become broad categories, never paths, query data or full domains", () => {
  assert.equal(classifySource("", "shop.example"), "direct");
  assert.equal(classifySource("https://shop.example/example?contact=secret", "shop.example"), "direct");
  assert.equal(classifySource("https://www.google.com.gh/search?q=private", "shop.example"), "search");
  assert.equal(classifySource("https://l.instagram.com/?next=private", "shop.example"), "social");
  assert.equal(classifySource("https://instagram.com.fake.example/?token=private", "shop.example"), "referral");
  assert.equal(classifySource("file:///tmp/draft", "shop.example"), "direct");
  assert.equal(normalizedCountry("GH"), "GH");
  for (const value of ["UK123", "gb", "XX", null]) assert.equal(normalizedCountry(value), "ZZ");
});

test("accepts only minimal, fresh opt-in snapshots and withdrawal", () => {
  const now = 1766300000000;
  const id = "47db0b2a-ec81-4e9e-b9a0-11743ccbeb44";
  const sample = { kind: "record", id, source: "social", hasCart: true, observedAt: now };
  assert.deepEqual(parseShopSignal(sample, now), sample);
  assert.deepEqual(parseShopSignal({ kind: "forget", id }, now), { kind: "forget", id });
  for (const invalid of [
    { ...sample, productId: "private-sku" }, { ...sample, email: "shopper@example.com" },
    { ...sample, observedAt: now - 120001 }, { ...sample, observedAt: now + 30001 },
    { ...sample, id: "not-a-uuid" }, { ...sample, source: "https://site.invalid" },
    { ...sample, hasCart: 1 }, { kind: "forget", id, identity: "unneeded" },
  ]) assert.equal(parseShopSignal(invalid, now), null);
});

test("analytics remains opted-out and server-admin only", () => {
  const env = readFileSync(new URL("../.env.example", import.meta.url), "utf8");
  assert.match(env, /^NEXT_PUBLIC_SHOP_INSIGHTS_ENABLED=false$/m);
  assert.match(env, /^SHOP_INSIGHTS_SALES_ENABLED=false$/m);
  const page = readFileSync(new URL("../src/app/admin/page.tsx", import.meta.url), "utf8");
  assert.ok(page.indexOf("if (!session.authorized)") < page.indexOf("    readShopInsights(),"));
});

test("an explicitly enabled but unconfigured capture service is unavailable, not off or a fake zero", async () => {
  const source = readFileSync(new URL("../src/lib/data/shop-insights.server.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    moduleName: "shop-insights-fixture",
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  for (const [flag, expected] of [["false", "off"], ["true", "unavailable"]]) {
    const exports = {};
    vm.runInNewContext(outputText, {
      exports,
      process: { env: { NEXT_PUBLIC_SHOP_INSIGHTS_ENABLED: flag } },
      require(name) {
        if (name === "server-only") return {};
        if (name === "pg") return { Pool: class { constructor() { throw new Error("No database should be opened"); } } };
        throw new Error("Unexpected fixture import: " + name);
      },
    });
    assert.equal(exports.trafficEnabled(), false);
    const insight = await exports.readShopInsights();
    assert.equal(insight.traffic.state, expected);
    assert.equal(insight.sales.state, "off");
  }
});

test("a pending empty-cart response does not suppress a newer non-empty snapshot", async () => {
  const id = "47db0b2a-ec81-4e9e-b9a0-11743ccbeb44";
  const consent = { id, since: Date.now(), source: "direct" };
  const route = "/cart";
  const component = readFileSync(new URL("../src/components/shop-insights-consent.tsx", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(component, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  });
  const refs = [];
  const sent = [];
  const callbacks = [];
  const exports = {};
  let itemCount = 0;
  let refIndex = 0;
  let stateIndex = 0;
  let effectIndex = 0;
  const imports = {
    "react/jsx-runtime": { jsx() {}, jsxs() {} },
    react: {
      useRef(initial) { return (refs[refIndex++] ??= { current: initial }); },
      useState() { return [stateIndex++ === 0 ? consent : false, () => {}]; },
      useEffect(effect) { if (effectIndex++ === 1) effect(); },
    },
    "next/navigation": { usePathname: () => route },
    "@/components/cart-provider": { useCart: () => ({ itemCount, hydrated: true }) },
    "@/lib/shop-insights": {},
  };
  vm.runInNewContext(outputText, {
    exports, require: (name) => imports[name],
    process: { env: { NEXT_PUBLIC_SHOP_INSIGHTS_ENABLED: "true" } },
    localStorage: { getItem: () => JSON.stringify(consent) },
    navigator: {}, setTimeout: (fn) => callbacks.push(fn),
    fetch(_url, request) {
      return new Promise((resolve) => sent.push({ signal: JSON.parse(request.body), resolve }));
    },
  });
  function snapshot(count) {
    itemCount = count;
    refIndex = stateIndex = effectIndex = 0;
    exports.ShopInsightsConsent();
    callbacks.splice(0).forEach((fn) => fn());
  }
  async function acknowledge(index, ok = true) {
    sent[index].resolve({ ok });
    await new Promise((resolve) => setImmediate(resolve));
  }

  snapshot(1);
  await acknowledge(0);
  snapshot(0); // Server has not answered yet.
  snapshot(1);
  assert.deepEqual(sent.map(({ signal }) => signal.hasCart), [true, false, true]);
  assert.ok(sent[2].signal.observedAt > sent[1].signal.observedAt);
  await acknowledge(2);
  await acknowledge(1); // A late result must not replace the current request state.
  snapshot(1);
  assert.equal(sent.length, 3);
  snapshot(0);
  await acknowledge(3, false);
  snapshot(0);
  assert.equal(sent.length, 5); // A failed latest snapshot can be retried.
});
