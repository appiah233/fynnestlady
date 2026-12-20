import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { platformSafetyViolations } from "../scripts/bot-core.mjs";
import {
  isMessageStatus,
  isMessageTopic,
  MESSAGE_STATUSES,
  MESSAGE_TOPICS,
  validateMessageInput,
  validateMessageUpdate,
  isInboxMessageId,
} from "../src/lib/data/messages.ts";

const ROOT = process.cwd();

const AUDITED_FILES = [
  "src/app/admin/page.tsx",
  "src/app/api/admin/messages/route.ts",
  "src/app/api/admin/messages/[id]/route.ts",
  "src/app/api/admin/products/route.ts",
  "src/app/api/admin/products/[id]/route.ts",
  "src/app/api/messages/route.ts",
  "src/app/cart/page.tsx",
  "src/app/contact/page.tsx",
  "src/app/page.tsx",
  "src/app/shop/page.tsx",
  "src/app/shop/shop-client.tsx",
  "src/components/admin/admin-dashboard.tsx",
  "src/components/admin/message-manager.tsx",
  "src/components/admin/product-manager.tsx",
  "src/components/contact/contact-form.tsx",
  "src/components/footer.tsx",
  "src/components/header.tsx",
  "src/components/sections/featured-products.tsx",
  "src/components/sections/hero.tsx",
  "src/components/ui/product-card.tsx",
  "src/lib/auth/admin.server.ts",
  "src/lib/data/messages.ts",
  "src/lib/data/contact-writer.server.ts",
  "src/lib/data/customer-inbox.server.ts",
  "src/lib/data/products.server.ts",
  "src/lib/data/store.server.ts",
  "supabase/migrations/20261220150000_customer_messages.sql",
  "supabase/migrations/20261220210000_customer_message_durable_access.sql",
];

test("validateMessageInput accepts a valid full submission and normalizes fields", () => {
  const result = validateMessageInput({
    customerName: "  Ama Mensah  ",
    customerEmail: "  AMA@Example.COM ",
    customerPhone: "+233 24 000 1234",
    topic: "product-inquiry",
    subject: "  Question about Glow Serum  ",
    message: "  Hello, is the Glow Serum suitable for sensitive skin?  ",
    productSlug: "  GLOW-SERUM-30ML ",
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.data, {
      customerName: "Ama Mensah",
      customerEmail: "ama@example.com",
      customerPhone: "+233 24 000 1234",
      topic: "product-inquiry",
      subject: "Question about Glow Serum",
      message: "Hello, is the Glow Serum suitable for sensitive skin?",
      productSlug: "glow-serum-30ml",
    });
  }
});

test("validateMessageInput defaults omitted topic to general and omits empty optional fields", () => {
  const result = validateMessageInput({
    customerName: "Kofi Boateng",
    customerEmail: "kofi@example.com",
    customerPhone: "   ",
    subject: "Delivery question",
    message: "How long does delivery to Kumasi usually take?",
    productSlug: "",
  });

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.topic, "general");
    assert.equal("customerPhone" in result.data, false);
    assert.equal("productSlug" in result.data, false);
  }
});

test("validateMessageInput rejects non-object payloads", () => {
  for (const invalid of [null, undefined, "string", 123, []]) {
    const result = validateMessageInput(invalid);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.match(result.error, /valid JSON object/i);
    }
  }
});

test("validateMessageInput reports missing required fields", () => {
  const result = validateMessageInput({});
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.ok(result.fieldErrors.customerName);
    assert.ok(result.fieldErrors.customerEmail);
    assert.ok(result.fieldErrors.subject);
    assert.ok(result.fieldErrors.message);
  }
});

test("validateMessageInput rejects invalid email addresses", () => {
  for (const badEmail of ["not-an-email", "missing@domain", "@example.com", "a b@example.com"]) {
    const result = validateMessageInput({
      customerName: "Ama Mensah",
      customerEmail: badEmail,
      subject: "Order help",
      message: "I need help checking my recent skincare order.",
    });
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.ok(result.fieldErrors.customerEmail);
    }
  }
});

test("validateMessageInput validates topic values and type guards", () => {
  for (const topic of MESSAGE_TOPICS) {
    assert.equal(isMessageTopic(topic), true);
    const result = validateMessageInput({
      customerName: "Ama Mensah",
      customerEmail: "ama@example.com",
      topic,
      subject: "Topic check",
      message: "Checking that every allowed topic passes validation.",
    });
    assert.equal(result.ok, true);
  }

  assert.equal(isMessageTopic("unknown-topic"), false);
  for (const status of MESSAGE_STATUSES) {
    assert.equal(isMessageStatus(status), true);
  }
  assert.equal(isMessageStatus("deleted"), false);

  const badTopicResult = validateMessageInput({
    customerName: "Ama Mensah",
    customerEmail: "ama@example.com",
    topic: "invalid-topic",
    subject: "Topic check",
    message: "Checking that an invalid topic is rejected properly.",
  });
  assert.equal(badTopicResult.ok, false);
  if (!badTopicResult.ok) {
    assert.ok(badTopicResult.fieldErrors.topic);
  }
});

test("validateMessageInput enforces length bounds and optional field formats", () => {
  const tooShort = validateMessageInput({
    customerName: "A",
    customerEmail: "ama@example.com",
    subject: "Hi",
    message: "Too short",
  });
  assert.equal(tooShort.ok, false);
  if (!tooShort.ok) {
    assert.ok(tooShort.fieldErrors.customerName);
    assert.ok(tooShort.fieldErrors.subject);
    assert.ok(tooShort.fieldErrors.message);
  }

  const tooLong = validateMessageInput({
    customerName: "A".repeat(121),
    customerEmail: `${"a".repeat(190)}@example.com`,
    customerPhone: "abc",
    subject: "S".repeat(161),
    message: "M".repeat(4001),
    productSlug: "Invalid Slug!!",
  });
  assert.equal(tooLong.ok, false);
  if (!tooLong.ok) {
    assert.ok(tooLong.fieldErrors.customerName);
    assert.ok(tooLong.fieldErrors.customerEmail);
    assert.ok(tooLong.fieldErrors.customerPhone);
    assert.ok(tooLong.fieldErrors.subject);
    assert.ok(tooLong.fieldErrors.message);
    assert.ok(tooLong.fieldErrors.productSlug);
  }
});

test("newly added and modified src/ and supabase/migrations/ files have zero platform safety violations", () => {
  const paths = [];
  const texts = [];

  for (const relPath of AUDITED_FILES) {
    const absPath = path.join(ROOT, relPath);
    assert.equal(fs.existsSync(absPath), true, `Expected file to exist: ${relPath}`);
    paths.push(relPath);
    texts.push(fs.readFileSync(absPath, "utf8"));
  }

  const violations = platformSafetyViolations(paths, texts);
  assert.deepEqual(violations, []);
});

test("customer_messages migration enables RLS, defines admin policies, and avoids destructive SQL", () => {
  const relPath = "supabase/migrations/20261220150000_customer_messages.sql";
  const sql = fs.readFileSync(path.join(ROOT, relPath), "utf8");

  assert.match(sql, /create table if not exists public\.customer_messages/i);
  assert.match(sql, /alter table public\.customer_messages enable row level security/i);
  assert.match(sql, /create policy customer_messages_public_insert/i);
  assert.match(sql, /create policy customer_messages_admin_read/i);
  assert.match(sql, /create policy customer_messages_admin_update/i);
  assert.match(sql, /create policy customer_messages_admin_delete/i);
  assert.match(sql, /private\.admin_memberships/i);

  assert.doesNotMatch(sql, /\bDROP\s+(?:TABLE|SCHEMA|DATABASE)\b/i);
  assert.doesNotMatch(sql, /\bTRUNCATE\b/i);
  assert.doesNotMatch(sql, /\bDISABLE\s+ROW\s+LEVEL\s+SECURITY\b/i);
  assert.doesNotMatch(sql, /\bDELETE\s+FROM\s+[a-z0-9_."]+\s*;/i);

  assert.deepEqual(platformSafetyViolations([relPath], [sql]), []);
});

test("inbox patch can update only status/notes, and empty notes clear the field", () => {
  assert.deepEqual(
    validateMessageUpdate({ status: "replied", adminNotes: "  ", customerEmail: "ignored" }),
    { ok: true, data: { status: "replied", adminNotes: null } },
  );
  assert.deepEqual(validateMessageUpdate({}), { ok: true, data: {} });
  for (const invalid of [[], { status: "resolved" }, { adminNotes: 2 }, { adminNotes: "a".repeat(2001) }]) {
    assert.equal(validateMessageUpdate(invalid).ok, false);
  }
  assert.equal(isInboxMessageId("30000000-0000-4000-8000-000000000023"), true);
  assert.equal(isInboxMessageId("msg-legacy"), false);
});
