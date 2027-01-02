import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

function fixture(relativePath, modules, env = {}) {
  const source = readFileSync(new URL(relativePath, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: relativePath,
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  });
  const mod = { exports: {} };
  vm.runInNewContext(outputText, {
    exports: mod.exports,
    require(name) {
      if (!(name in modules)) throw new Error("Unexpected import: " + name);
      return modules[name];
    },
    process: { env: { NODE_ENV: "production", ...env } },
  });
  return mod.exports;
}

const ui = {
  "react/jsx-runtime": { Fragment, jsx, jsxs },
  "next/link": { default: "test-link" },
  "@/components/ui/logo": { Logo: "test-logo" },
  "lucide-react": { ArrowLeft: "test-icon", Lock: "test-icon", ShieldAlert: "test-icon" },
};
function find(element, predicate) {
  if (Array.isArray(element)) return element.map((x) => find(x, predicate)).find(Boolean);
  if (!element?.props) return undefined;
  return predicate(element) ? element : find(element.props.children, predicate);
}

test("admin entry configures a fixed dashboard return without changing customer sign-in", async () => {
  const { default: signIn } = fixture("../src/app/sign-in/[[...sign-in]]/page.tsx", {
    ...ui, "@clerk/nextjs": { SignIn: "test-sign-in" },
    "@/lib/env": { isClerkConfigured: () => true },
  });
  const component = async (query) => find(
    await signIn({ searchParams: Promise.resolve(query) }),
    (node) => node.type === "test-sign-in"
  );
  assert.equal((await component({ continue: "admin", redirect_url: "https://example.invalid" })).props.forceRedirectUrl, "/admin");
  for (const query of [{}, { continue: "https://example.invalid" }, { continue: ["admin", "admin"] }]) {
    assert.equal((await component(query)).props.forceRedirectUrl, undefined);
  }
});

function adminFixture({ user, userId, configured = true, unavailable = false } = {}) {
  return fixture("../src/lib/auth/admin.server.ts", {
    "server-only": {},
    "@/lib/env": { isClerkConfigured: () => configured },
    "@clerk/nextjs/server": {
      auth: async () => ({ userId }),
      currentUser: async () => {
        if (unavailable) throw new Error("Synthetic identity service failure");
        return user;
      },
    },
  }, { CLERK_SECRET_KEY: "test-fixture", ADMIN_EMAILS: "admin@example.test", ADMIN_USER_IDS: "explicit-admin" }).getAdminSession;
}

test("Clerk authorization respects trusted role/ID and requires verification for email allowlist", async () => {
  const user = (status, role) => ({
    publicMetadata: { role },
    emailAddresses: [{ emailAddress: "ADMIN@example.test", verification: { status } }],
  });
  for (const [userId, profile, allowed] of [
    ["user-a", user("verified"), true],
    ["user-a", user("unverified"), false],
    ["user-a", { emailAddresses: [{ emailAddress: "admin@example.test" }] }, false],
    ["user-a", { emailAddresses: [{ emailAddress: "shopper@example.test", verification: { status: "verified" } }] }, false],
    ["role-admin", user("unverified", "admin"), true],
    ["explicit-admin", { emailAddresses: [] }, true],
    [null, user("verified", "admin"), false],
  ]) {
    assert.equal((await adminFixture({ user: profile, userId })()).authorized, allowed);
  }
  assert.equal((await adminFixture({ configured: false })()).authorized, false);
  assert.equal((await adminFixture({ userId: "role-admin", unavailable: true })()).authorized, false);
});

test("admin page loads shop management data only after successful authorization", async () => {
  let session = { authorized: false, reason: "unauthenticated" };
  let durable = false;
  let durableUnavailable = false;
  let shipping = false;
  let shippingChecks = 0;
  const reads = [];
  const reader = (key) => async () => { reads.push(key); return []; };
  const { default: page } = fixture("../src/app/admin/page.tsx", {
    ...ui,
    "@/components/admin/admin-dashboard": { AdminDashboard: "test-dashboard" },
    "@/lib/auth/admin.server": { getAdminSession: () => session },
    "@/lib/shipping/shipping.server": { shippingEnabled: () => { shippingChecks++; return shipping; } },
    "@/lib/data/store.server": { listManagedProducts: reader("products"), listDiscounts: reader("discounts") },
    "@/lib/data/customer-inbox.server": { listInboxMessages: reader("messages") },
    "@/lib/data/shop-insights.server": { readShopInsights: () => { reads.push("insights"); return { traffic: { state: "off" }, sales: { state: "off" } }; } },
    "@/lib/data/catalogue-durable.server": {
      durableCatalogueEnabled: () => durable,
      listDurableProducts: async () => {
        if (durableUnavailable) throw new Error("fixture outage");
        return reader("durable products")();
      },
    },
  });
  assert.ok(find(await page(), (node) => node.props.href === "/sign-in?continue=admin"));
  session = { authorized: false, reason: "forbidden" };
  assert.equal(find(await page(), (node) => node.type === "test-dashboard"), undefined);
  assert.equal(reads.length, 0);
  assert.equal(shippingChecks, 0);
  session = { authorized: true, mode: "clerk", userId: "verified-admin" };
  const dashboard = await page();
  assert.equal(dashboard.type, "test-dashboard");
  assert.deepEqual(reads.sort(), ["discounts", "insights", "messages", "products"]);
  assert.ok(Array.isArray(dashboard.props.initialProducts));
  assert.equal(dashboard.props.insights.traffic.state, "off");
  reads.length = 0;
  durable = true;
  assert.ok(Array.isArray((await page()).props.initialProducts));
  assert.deepEqual(reads.sort(), ["discounts", "durable products", "insights", "messages"]);
  durableUnavailable = true;
  assert.equal((await page()).props.initialProducts, null);
  shipping = true;
  assert.ok(find(await page(), (node) => node.props.href === "/admin/shipping"));
  session = { authorized: true, mode: "local-dev", userId: "local-admin" };
  assert.equal(find(await page(), (node) => node.props.href === "/admin/shipping"), undefined);
});

test("navigation returns a private boolean only for a Clerk-authorized admin", async () => {
  let session;
  const { GET, dynamic } = fixture("../src/app/api/admin/navigation/route.ts", {
    "next/server": { NextResponse: { json: (body, init) => ({ body, ...init }) } },
    "@/lib/auth/admin.server": { getAdminSession: async () => session },
  });
  assert.equal(dynamic, "force-dynamic");
  for (const [identity, allowed] of [
    [{ authorized: false, mode: "clerk", reason: "unauthenticated" }, false],
    [{ authorized: false, mode: "clerk", reason: "forbidden", userId: "shopper" }, false],
    [{ authorized: true, mode: "local-dev", userId: "local-admin" }, false],
    [{ authorized: true, mode: "clerk", userId: "verified-admin" }, true],
  ]) {
    session = identity;
    const response = await GET();
    assert.equal(response.status, allowed ? 200 : 403);
    assert.equal(response.headers["Cache-Control"], "private, no-store");
    assert.equal(JSON.stringify(response.body), JSON.stringify({ canManageShop: allowed }));
  }
});

test("Manage Shop follows Contact on desktop and mobile only for the active allowed session", () => {
  let auth = { isLoaded: true, isSignedIn: true, sessionId: "session-admin" };
  let authorizedSession = "session-admin";
  let useClerk = true;
  const modules = {
    ...ui,
    "react": {
      useEffect: () => {},
      useState: (initial) => [
        initial === null ? authorizedSession : initial === false ? true : initial,
        () => {},
      ],
      useMemo: () => [],
    },
    "@clerk/nextjs": { Show: "test-show", UserButton: "test-user-button", useAuth: () => auth },
    "next/navigation": { usePathname: () => "/admin", useRouter: () => ({}) },
    "lucide-react": Object.fromEntries(["Menu", "Search", "ShoppingCart", "ShieldCheck", "User", "X"].map((key) => [key, "test-icon"])),
    "@/components/cart-provider": { useCart: () => ({ itemCount: 0 }) },
    "@/lib/data/products": { VERIFIED_PRODUCTS: [] },
    "@/lib/utils": { formatPrice: () => "" },
    "@/lib/env": { isClerkConfigured: () => useClerk },
  };
  const { Header } = fixture("../src/components/header.tsx", modules);
  function collect(element, predicate) {
    if (Array.isArray(element)) return element.flatMap((x) => collect(x, predicate));
    if (!element?.props) return [];
    return [...(predicate(element) ? [element] : []), ...collect(element.props.children, predicate)];
  }
  for (const [identity, approved, configured, visible] of [
    [auth, "session-admin", true, true],
    [{ ...auth, sessionId: "session-shopper" }, "session-admin", true, false],
    [{ ...auth, isSignedIn: false, sessionId: null }, "session-admin", true, false],
    [{ ...auth, isLoaded: false }, "session-admin", true, false],
    [auth, null, true, false],
    [auth, "session-admin", false, false],
  ]) {
    auth = identity;
    authorizedSession = approved;
    useClerk = configured;
    let element = Header();
    while (typeof element.type === "function") element = element.type(element.props);
    for (const label of ["Main navigation", "Mobile navigation"]) {
      const navigation = find(element, (x) => x.props["aria-label"] === label);
      const links = collect(navigation, (x) => x.type === "test-link");
      assert.equal(links.some((x) => x.props.href === "/admin"), visible, label);
      assert.equal(links.at(visible ? -2 : -1).props.href, "/contact", label);
      if (visible) {
        assert.equal(links.at(-1).props.href, "/admin", label);
        assert.equal(links.at(-1).props["aria-current"], "page", label);
      }
    }
    const allLinks = collect(element, (x) => x.type === "test-link");
    assert.equal(allLinks.filter((x) => x.props.href === "/admin").length, visible ? 2 : 0);
  }
});
