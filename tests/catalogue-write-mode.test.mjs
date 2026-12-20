import assert from "node:assert/strict";
import { test } from "node:test";
import { allowsLocalCatalogueFixtureWrites } from "../src/lib/data/catalogue-write-mode.ts";

const local = {
  nodeEnv: "development",
  vercel: undefined,
  mode: "local-dev",
  usingSupabase: false,
};

test("catalogue writes may use fixtures only in unconfigured local development", () => {
  assert.equal(allowsLocalCatalogueFixtureWrites(local), true);
});

test("catalogue fixtures cannot accept writes in hosted, authorised real, or read-only-catalogue sessions", () => {
  for (const overrides of [
    { nodeEnv: "production" },
    { nodeEnv: "test" },
    { nodeEnv: undefined },
    { vercel: "1" },
    { mode: "clerk" },
    { usingSupabase: true },
  ]) {
    assert.equal(
      allowsLocalCatalogueFixtureWrites({ ...local, ...overrides }),
      false,
      JSON.stringify(overrides),
    );
  }
});
