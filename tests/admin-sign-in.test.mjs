import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { jsx, jsxs } from "react/jsx-runtime";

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
  "react/jsx-runtime": { jsx, jsxs },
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
  const reads = [];
  const reader = (key) => async () => { reads.push(key); return []; };
  const { default: page } = fixture("../src/app/admin/page.tsx", {
    ...ui,
    "@/components/admin/admin-dashboard": { AdminDashboard: "test-dashboard" },
    "@/lib/auth/admin.server": { getAdminSession: () => session },
    "@/lib/data/store.server": { listManagedProducts: reader("products"), listDiscounts: reader("discounts") },
    "@/lib/data/customer-inbox.server": { listInboxMessages: reader("messages") },
  });
  assert.ok(find(await page(), (node) => node.props.href === "/sign-in?continue=admin"));
  session = { authorized: false, reason: "forbidden" };
  assert.equal(find(await page(), (node) => node.type === "test-dashboard"), undefined);
  assert.equal(reads.length, 0);
  session = { authorized: true, mode: "clerk", userId: "verified-admin" };
  const dashboard = await page();
  assert.equal(dashboard.type, "test-dashboard");
  assert.deepEqual(reads.sort(), ["discounts", "messages", "products"]);
  assert.ok(Array.isArray(dashboard.props.initialProducts));
});
