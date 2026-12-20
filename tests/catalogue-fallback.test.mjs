import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { platformSafetyViolations } from "../scripts/bot-core.mjs";

const ROOT = process.cwd();

test("catalogue server reader falls back gracefully in production on Supabase errors", () => {
  const filePath = path.join(ROOT, "src/lib/data/products.server.ts");
  const content = fs.readFileSync(filePath, "utf8");

  assert.equal(
    platformSafetyViolations("src/lib/data/products.server.ts", content).length,
    0,
    "products.server.ts must have zero platform safety violations"
  );

  // Must not gate fallback behind NODE_ENV !== "production"
  assert.doesNotMatch(
    content,
    /NODE_ENV\s*!==\s*["']production["']/,
    "fetchAllProducts must fall back in production as well as development"
  );

  // Must handle both error fallback and empty-catalogue fallback
  assert.match(content, /loadFallbackProducts/);
  assert.match(content, /result\.length\s*===\s*0/);
  assert.match(content, /VERIFIED_PRODUCTS/);
});

test("root error boundary exists and satisfies platform safety", () => {
  const filePath = path.join(ROOT, "src/app/error.tsx");
  assert.equal(fs.existsSync(filePath), true, "src/app/error.tsx must exist");

  const content = fs.readFileSync(filePath, "utf8");
  assert.match(content, /^"use client";/, "error.tsx must be a Client Component");
  assert.equal(
    platformSafetyViolations("src/app/error.tsx", content).length,
    0,
    "src/app/error.tsx must have zero platform safety violations"
  );
  assert.doesNotMatch(content, /\bSparkles\b/, "error.tsx must not use Sparkles icon");
  assert.match(content, /reset/, "error.tsx must wire the Next.js reset handler");
});
