/**
 * FYNNESTLADY SKINCARE — CUSTOMER MESSAGES DOMAIN (CLIENT & SERVER SAFE)
 *
 * Pure TypeScript module with zero SDK imports so client components and
 * server routes can share message types, labels, and input validation.
 */

export const MESSAGE_TOPICS = [
  "product-inquiry",
  "order-support",
  "skincare-routine",
  "wholesale",
  "general",
] as const;

export type MessageTopic = (typeof MESSAGE_TOPICS)[number];

export const MESSAGE_STATUSES = [
  "unread",
  "read",
  "replied",
  "archived",
] as const;

export type MessageStatus = (typeof MESSAGE_STATUSES)[number];

export interface CustomerMessage {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  topic: MessageTopic;
  subject: string;
  message: string;
  productSlug?: string;
  status: MessageStatus;
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateMessageInput {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  topic: MessageTopic;
  subject: string;
  message: string;
  productSlug?: string;
}

export const MESSAGE_TOPIC_LABELS: Record<MessageTopic, string> = {
  "product-inquiry": "Product Inquiry",
  "order-support": "Order Support",
  "skincare-routine": "Skincare Routine",
  wholesale: "Wholesale & Stockists",
  general: "General Inquiry",
};

export const MESSAGE_STATUS_LABELS: Record<MessageStatus, string> = {
  unread: "Unread",
  read: "Read",
  replied: "Replied",
  archived: "Archived",
};

export type MessageValidationResult =
  | { ok: true; data: CreateMessageInput }
  | { ok: false; error: string; fieldErrors: Record<string, string> };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{6,30}$/;
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function isMessageTopic(value: unknown): value is MessageTopic {
  return (
    typeof value === "string" &&
    (MESSAGE_TOPICS as readonly string[]).includes(value)
  );
}

export function isMessageStatus(value: unknown): value is MessageStatus {
  return (
    typeof value === "string" &&
    (MESSAGE_STATUSES as readonly string[]).includes(value)
  );
}

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function validateMessageInput(input: unknown): MessageValidationResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      ok: false,
      error: "Request body must be a valid JSON object.",
      fieldErrors: { _form: "Request body must be a valid JSON object." },
    };
  }

  const raw = input as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};

  const customerName = asTrimmedString(raw.customerName);
  if (customerName.length < 2) {
    fieldErrors.customerName = "Please enter your full name (at least 2 characters).";
  } else if (customerName.length > 120) {
    fieldErrors.customerName = "Name must be 120 characters or fewer.";
  }

  const customerEmail = asTrimmedString(raw.customerEmail).toLowerCase();
  if (!customerEmail) {
    fieldErrors.customerEmail = "Please enter your email address.";
  } else if (customerEmail.length > 200 || !EMAIL_PATTERN.test(customerEmail)) {
    fieldErrors.customerEmail = "Please enter a valid email address.";
  }

  const rawPhone = asTrimmedString(raw.customerPhone);
  let customerPhone: string | undefined;
  if (rawPhone.length > 0) {
    if (!PHONE_PATTERN.test(rawPhone)) {
      fieldErrors.customerPhone =
        "Please enter a valid phone number (6 to 30 digits/symbols).";
    } else {
      customerPhone = rawPhone;
    }
  }

  const rawTopic = asTrimmedString(raw.topic);
  let topic: MessageTopic = "general";
  if (rawTopic.length > 0) {
    if (!isMessageTopic(rawTopic)) {
      fieldErrors.topic = "Please choose a valid inquiry topic.";
    } else {
      topic = rawTopic;
    }
  }

  const subject = asTrimmedString(raw.subject);
  if (subject.length < 3) {
    fieldErrors.subject = "Please enter a subject (at least 3 characters).";
  } else if (subject.length > 160) {
    fieldErrors.subject = "Subject must be 160 characters or fewer.";
  }

  const message = asTrimmedString(raw.message);
  if (message.length < 10) {
    fieldErrors.message = "Please enter a message (at least 10 characters).";
  } else if (message.length > 4000) {
    fieldErrors.message = "Message must be 4000 characters or fewer.";
  }

  const rawSlug = asTrimmedString(raw.productSlug).toLowerCase();
  let productSlug: string | undefined;
  if (rawSlug.length > 0) {
    if (rawSlug.length > 120 || !SLUG_PATTERN.test(rawSlug)) {
      fieldErrors.productSlug = "Invalid product reference.";
    } else {
      productSlug = rawSlug;
    }
  }

  const errorKeys = Object.keys(fieldErrors);
  if (errorKeys.length > 0) {
    return {
      ok: false,
      error: fieldErrors[errorKeys[0]],
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      customerName,
      customerEmail,
      ...(customerPhone ? { customerPhone } : {}),
      topic,
      subject,
      message,
      ...(productSlug ? { productSlug } : {}),
    },
  };
}

export type MessageUpdate = { status?: MessageStatus; adminNotes?: string | null };

export type MessageUpdateResult =
  | { ok: true; data: MessageUpdate }
  | { ok: false; error: string; fieldErrors: Record<string, string> };

export function validateMessageUpdate(input: unknown): MessageUpdateResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    const error = "Update payload must be a JSON object.";
    return { ok: false, error, fieldErrors: { _form: error } };
  }

  const raw = input as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};
  const data: MessageUpdate = {};

  if (raw.status !== undefined) {
    if (isMessageStatus(raw.status)) {
      data.status = raw.status;
    } else {
      fieldErrors.status =
        "Status must be 'unread', 'read', 'replied', or 'archived'.";
    }
  }

  if (raw.adminNotes !== undefined) {
    if (raw.adminNotes === null) {
      data.adminNotes = null;
    } else if (typeof raw.adminNotes !== "string") {
      fieldErrors.adminNotes = "Admin notes must be a string.";
    } else {
      const trimmed = raw.adminNotes.trim();
      if (trimmed.length > 2000) {
        fieldErrors.adminNotes = "Admin notes must be 2000 characters or fewer.";
      } else {
        data.adminNotes = trimmed || null;
      }
    }
  }

  const error = Object.values(fieldErrors)[0];
  return error ? { ok: false, error, fieldErrors } : { ok: true, data };
}

export function isInboxMessageId(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
