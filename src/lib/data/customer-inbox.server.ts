import "server-only";

import { auth } from "@clerk/nextjs/server";
import { createClient } from "@supabase/supabase-js";
import type { AdminSession } from "@/lib/auth/admin.server";
import type {
  CustomerMessage,
  MessageStatus,
  MessageUpdate,
} from "@/lib/data/messages";
import { publicSupabaseConfig } from "@/lib/env";

type AuthorizedAdmin = Extract<AdminSession, { authorized: true }>;

type MessageRow = {
  id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  topic: CustomerMessage["topic"];
  subject: string;
  message: string;
  product_slug: string | null;
  status: MessageStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
};

const fields =
  "id, customer_name, customer_email, customer_phone, topic, subject, message, product_slug, status, admin_notes, created_at, updated_at";

function mapMessage(row: MessageRow): CustomerMessage {
  return {
    id: row.id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone ?? undefined,
    topic: row.topic,
    subject: row.subject,
    message: row.message,
    productSlug: row.product_slug ?? undefined,
    status: row.status,
    adminNotes: row.admin_notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function inboxClient(session: AuthorizedAdmin) {
  if (session.mode !== "clerk") throw new Error("Clerk session required for inbox");
  const clerk = await auth();
  if (clerk.userId !== session.userId) throw new Error("Admin session mismatch");
  const token = await clerk.getToken();
  if (!token) throw new Error("Admin token unavailable");
  const { url, publishableKey } = publicSupabaseConfig();
  return createClient(url, publishableKey, {
    accessToken: async () => token,
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (request, init) => fetch(request, { ...init, cache: "no-store" }),
    },
  });
}

export async function listInboxMessages(
  session: AuthorizedAdmin,
  status?: MessageStatus,
) {
  const supabase = await inboxClient(session);
  let query = supabase
    .from("customer_messages")
    .select(fields)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw new Error("Inbox read failed");
  return (data as MessageRow[]).map(mapMessage);
}

export async function updateInboxMessage(
  session: AuthorizedAdmin,
  id: string,
  patch: MessageUpdate,
) {
  const supabase = await inboxClient(session);
  const { data, error } = await supabase
    .from("customer_messages")
    .update({
      ...(patch.status === undefined ? {} : { status: patch.status }),
      ...(patch.adminNotes === undefined ? {} : { admin_notes: patch.adminNotes }),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select(fields)
    .maybeSingle();
  if (error) throw new Error("Inbox update failed");
  return data ? mapMessage(data as MessageRow) : null;
}

export async function deleteInboxMessage(session: AuthorizedAdmin, id: string) {
  const supabase = await inboxClient(session);
  const { data, error } = await supabase
    .from("customer_messages")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) throw new Error("Inbox delete failed");
  return Boolean(data);
}
