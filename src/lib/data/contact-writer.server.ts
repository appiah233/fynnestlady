import "server-only";

import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import type { CreateMessageInput } from "@/lib/data/messages";

let pool: Pool | undefined;

function contactWriter() {
  if (pool) return pool;

  const raw = process.env.CUSTOMER_MESSAGES_DATABASE_URL?.trim();
  if (!raw) throw new Error("Contact writer is not configured");
  const url = new URL(raw);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.hostname ||
    !url.username ||
    !url.password ||
    url.pathname.length < 2
  ) {
    throw new Error("Invalid contact writer configuration");
  }

  // Pass fields explicitly so URL query options cannot disable TLS or alter
  // the role. Set the host name for normal certificate hostname validation.
  pool = new Pool({
    host: url.hostname,
    port: url.port ? Number(url.port) : 5432,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    ssl: { rejectUnauthorized: true },
    max: 2,
    connectionTimeoutMillis: 4_000,
    idleTimeoutMillis: 10_000,
    statement_timeout: 5_000,
    query_timeout: 6_000,
  });
  // A terminated idle connection should be discarded, not crash the process.
  // Never log a driver error that may contain connection/record details.
  pool.on("error", () => {});
  return pool;
}

export async function saveContactMessage(input: CreateMessageInput) {
  const id = randomUUID();
  const result = await contactWriter().query(
    `insert into public.customer_messages
      (id, customer_name, customer_email, customer_phone, topic, subject, message, product_slug)
      select $1::uuid, $2, $3, $4, $5, $6, $7, $8
      where pg_has_role(current_user, 'fynnest_contact_writer', 'USAGE')
        and not has_any_column_privilege('public.customer_messages', 'SELECT,UPDATE')
        and not has_table_privilege('public.customer_messages', 'DELETE,TRUNCATE,TRIGGER')`,
    [
      id,
      input.customerName,
      input.customerEmail,
      input.customerPhone ?? null,
      input.topic,
      input.subject,
      input.message,
      input.productSlug ?? null,
    ],
  );
  if (result.rowCount !== 1) throw new Error("Contact insert not confirmed");
  return id;
}
