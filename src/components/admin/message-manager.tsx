"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MailOpen,
  MessageSquare,
  Phone,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  MESSAGE_STATUS_LABELS,
  MESSAGE_TOPIC_LABELS,
  type CustomerMessage,
  type MessageStatus,
} from "@/lib/data/messages";

type FilterValue = "all" | MessageStatus;

const FILTER_OPTIONS: Array<{ value: FilterValue; label: string }> = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
  { value: "replied", label: "Replied" },
  { value: "archived", label: "Archived" },
];

const STATUS_OPTIONS: MessageStatus[] = [
  "unread",
  "read",
  "replied",
  "archived",
];

function getStatusBadgeClasses(status: MessageStatus): string {
  switch (status) {
    case "unread":
      return "bg-[#7c184a] text-white";
    case "read":
      return "bg-[#f3f4f6] text-[#111111]";
    case "replied":
      return "bg-[#edf7f1] text-[#286747]";
    case "archived":
      return "bg-[#f5f5f5] text-[#666666]";
  }
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GH", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function attachLightDismissFallback(dialog: HTMLDialogElement | null) {
  if (!dialog || typeof window === "undefined") return () => {};
  if ("closedBy" in HTMLDialogElement.prototype) return () => {};

  const isOutside = (e: PointerEvent) => {
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  let pressedOutside = false;
  const onPointerDown = (e: PointerEvent) => {
    pressedOutside = isOutside(e);
  };
  const onPointerUp = (e: PointerEvent) => {
    if (pressedOutside && isOutside(e)) {
      dialog.close();
    }
    pressedOutside = false;
  };

  dialog.addEventListener("pointerdown", onPointerDown);
  dialog.addEventListener("pointerup", onPointerUp);

  return () => {
    dialog.removeEventListener("pointerdown", onPointerDown);
    dialog.removeEventListener("pointerup", onPointerUp);
  };
}

interface MessageManagerProps {
  messages: CustomerMessage[];
  unavailable: boolean;
  initialStatusFilter?: FilterValue;
  onMessagesChange: Dispatch<SetStateAction<CustomerMessage[]>>;
}

export function MessageManager({
  messages,
  unavailable,
  initialStatusFilter = "all",
  onMessagesChange,
}: MessageManagerProps) {
  const [statusFilter, setStatusFilter] = useState<FilterValue>(initialStatusFilter);
  const [searchQuery, setSearchQuery] = useState("");
  const firstMessage = messages.find(m => initialStatusFilter === "all" || m.status === initialStatusFilter);
  const [selectedId, setSelectedId] = useState<string | null>(firstMessage?.id ?? null);
  const [notesDraft, setNotesDraft] = useState<string>(
    firstMessage?.adminNotes ?? "",
  );

  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    return attachLightDismissFallback(deleteDialogRef.current);
  }, []);

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((msg) => {
      if (statusFilter !== "all" && msg.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        msg.customerName.toLowerCase().includes(q) ||
        msg.customerEmail.toLowerCase().includes(q) ||
        msg.subject.toLowerCase().includes(q) ||
        msg.message.toLowerCase().includes(q)
      );
    });
  }, [messages, statusFilter, searchQuery]);

  const selectedMessage = useMemo(
    () => messages.find((m) => m.id === selectedId) ?? null,
    [messages, selectedId],
  );

  useEffect(() => {
    setNotesDraft(selectedMessage?.adminNotes ?? "");
  }, [selectedMessage?.id, selectedMessage?.adminNotes]);

  const countsByStatus = useMemo(() => {
    const counts: Record<FilterValue, number> = {
      all: messages.length,
      unread: 0,
      read: 0,
      replied: 0,
      archived: 0,
    };
    for (const msg of messages) {
      counts[msg.status] += 1;
    }
    return counts;
  }, [messages]);

  async function patchMessage(
    id: string,
    updates: { status?: MessageStatus; adminNotes?: string },
    successText?: string,
  ) {
    setIsUpdating(true);
    setToast(null);

    try {
      const response = await fetch(`/api/admin/messages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not update message.",
        );
      }

      const updated: CustomerMessage = data.message ?? {
        ...(messages.find((m) => m.id === id) as CustomerMessage),
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      onMessagesChange((prev) =>
        prev.map((item) => (item.id === id ? updated : item)),
      );

      if (successText) {
        setToast({ tone: "success", text: successText });
      }
    } catch (error) {
      setToast({
        tone: "error",
        text:
          error instanceof Error ? error.message : "Failed to update message.",
      });
    } finally {
      setIsUpdating(false);
    }
  }

  function handleSelectMessage(msg: CustomerMessage) {
    setSelectedId(msg.id);
    setNotesDraft(msg.adminNotes ?? "");
    if (msg.status === "unread") {
      void patchMessage(msg.id, { status: "read" });
    }
  }

  async function handleConfirmDelete() {
    if (!selectedMessage) return;
    setIsDeleting(true);
    setToast(null);

    try {
      const response = await fetch(`/api/admin/messages/${selectedMessage.id}`, {
        method: "DELETE",
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not delete message.",
        );
      }

      const deletedId = selectedMessage.id;
      const remaining = messages.filter((m) => m.id !== deletedId);
      onMessagesChange(remaining);
      setSelectedId(remaining[0]?.id ?? null);
      setToast({
        tone: "success",
        text: `Deleted message from ${selectedMessage.customerName}.`,
      });
      deleteDialogRef.current?.close();
    } catch (error) {
      setToast({
        tone: "error",
        text:
          error instanceof Error ? error.message : "Failed to delete message.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  if (unavailable) {
    return (
      <div
        role="status"
        className="rounded-[12px] border border-dashed border-[#dddddd] bg-[#fafafa] px-6 py-12 text-center"
      >
        <p className="text-base font-semibold text-[#111111]">Customer inbox unavailable</p>
        <p className="mt-1 text-xs text-[#666666]">Reload the page to try again.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filter Pills + Search */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter messages by status"
          className="flex flex-wrap gap-2"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = statusFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(option.value)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[#eeeeee] bg-white text-[#111111] hover:border-[#111111]"
                }`}
              >
                <span>{option.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#f3f4f6] text-[#666666]"
                  }`}
                >
                  {countsByStatus[option.value]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <label htmlFor="admin-message-search" className="sr-only">
            Search customer messages
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]"
            aria-hidden="true"
          />
          <input
            id="admin-message-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, email, subject..."
            className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white pl-10 pr-3 text-sm text-[#111111] placeholder:text-[#888888]"
          />
        </div>
      </div>

      {/* Feedback Banner */}
      {toast ? (
        <div
          role={toast.tone === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-[10px] border px-4 py-3 text-sm ${
            toast.tone === "success"
              ? "border-[#c6e4d2] bg-[#edf7f1] text-[#1f5137]"
              : "border-[#edc5cb] bg-[#fdf1f3] text-[#a12535]"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.tone === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-black/5"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Master-Detail Inbox */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Inbox List */}
        <div className="lg:col-span-5">
          {filteredMessages.length === 0 ? (
            <div className="rounded-[12px] border border-dashed border-[#dddddd] bg-[#fafafa] px-6 py-12 text-center">
              <MessageSquare
                className="mx-auto mb-2 h-6 w-6 text-[#666666]"
                aria-hidden="true"
              />
              <p className="text-base font-semibold text-[#111111]">
                No messages found
              </p>
              <p className="mt-1 text-xs text-[#666666]">
                Customer inquiries submitted from the storefront will appear
                here.
              </p>
            </div>
          ) : (
            <ul
              aria-label="Customer messages list"
              className="max-h-[680px] divide-y divide-[#eeeeee] overflow-y-auto rounded-[12px] border border-[#eeeeee] bg-white"
            >
              {filteredMessages.map((msg) => {
                const isSelected = msg.id === selectedMessage?.id;
                const isUnread = msg.status === "unread";
                return (
                  <li key={msg.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectMessage(msg)}
                      aria-current={isSelected ? "true" : undefined}
                      className={`w-full px-4 py-3.5 text-left transition-colors ${
                        isSelected ? "bg-[#fdf6f9]" : "hover:bg-[#fafafa]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {isUnread ? (
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#7c184a]"
                              aria-label="Unread"
                            />
                          ) : (
                            <MailOpen
                              className="h-3.5 w-3.5 shrink-0 text-[#888888]"
                              aria-hidden="true"
                            />
                          )}
                          <span
                            className={`truncate text-sm ${
                              isUnread
                                ? "font-bold text-[#111111]"
                                : "font-semibold text-[#111111]"
                            }`}
                          >
                            {msg.customerName}
                          </span>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClasses(msg.status)}`}
                        >
                          {MESSAGE_STATUS_LABELS[msg.status]}
                        </span>
                      </div>

                      <p
                        className={`mt-1 truncate text-sm ${
                          isUnread
                            ? "font-semibold text-[#111111]"
                            : "text-[#111111]"
                        }`}
                      >
                        {msg.subject}
                      </p>

                      <p className="mt-1 line-clamp-2 text-xs text-[#666666]">
                        {msg.message}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#666666]">
                        <span className="rounded-full bg-[#f3f4f6] px-2.5 py-0.5 font-semibold text-[#111111]">
                          {MESSAGE_TOPIC_LABELS[msg.topic] ?? msg.topic}
                        </span>
                        <time dateTime={msg.createdAt}>
                          {formatTimestamp(msg.createdAt)}
                        </time>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Message Detail Panel */}
        <div className="lg:col-span-7">
          {selectedMessage ? (
            <article className="rounded-[12px] border border-[#eeeeee] bg-white p-5 sm:p-6">
              {/* Header */}
              <div className="flex flex-col gap-3 border-b border-[#eeeeee] pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-xs font-semibold text-[#111111]">
                      {MESSAGE_TOPIC_LABELS[selectedMessage.topic] ??
                        selectedMessage.topic}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeClasses(selectedMessage.status)}`}
                    >
                      {MESSAGE_STATUS_LABELS[selectedMessage.status]}
                    </span>
                  </div>
                  <h2 className="text-xl font-semibold text-[#111111]">
                    {selectedMessage.subject}
                  </h2>
                  <p className="flex items-center gap-1.5 text-xs text-[#666666]">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <time dateTime={selectedMessage.createdAt}>
                      {formatTimestamp(selectedMessage.createdAt)}
                    </time>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="detail-status-select" className="sr-only">
                    Change message status
                  </label>
                  <select
                    id="detail-status-select"
                    value={selectedMessage.status}
                    disabled={isUpdating}
                    onChange={(e) =>
                      void patchMessage(
                        selectedMessage.id,
                        { status: e.target.value as MessageStatus },
                        `Marked message as ${MESSAGE_STATUS_LABELS[e.target.value as MessageStatus]}.`,
                      )
                    }
                    className="min-h-[44px] rounded-full border border-[#dddddd] bg-white px-4 text-xs font-semibold text-[#111111]"
                  >
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {MESSAGE_STATUS_LABELS[status]}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => deleteDialogRef.current?.showModal()}
                    aria-label="Delete message"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#edc5cb] text-[#a12535] transition-colors hover:bg-[#fdf1f3]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Customer Contact Metadata */}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[10px] bg-[#fafafa] px-4 py-3 text-sm">
                <div className="font-semibold text-[#111111]">
                  {selectedMessage.customerName}
                </div>
                <a
                  href={`mailto:${selectedMessage.customerEmail}?subject=${encodeURIComponent(`Re: ${selectedMessage.subject}`)}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#7c184a] hover:underline"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>{selectedMessage.customerEmail}</span>
                </a>
                {selectedMessage.customerPhone ? (
                  <a
                    href={`tel:${selectedMessage.customerPhone}`}
                    className="inline-flex items-center gap-1.5 text-[#111111] hover:text-[#7c184a]"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span>{selectedMessage.customerPhone}</span>
                  </a>
                ) : null}
                {selectedMessage.productSlug ? (
                  <Link
                    href={`/shop/${selectedMessage.productSlug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#8a651c] hover:underline"
                  >
                    <span>Product: {selectedMessage.productSlug}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>

              {/* Message Body */}
              <div className="mt-5 rounded-[10px] border border-[#eeeeee] bg-white p-4">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#111111]">
                  {selectedMessage.message}
                </p>
              </div>

              {/* Admin Reply / Internal Notes */}
              <div className="mt-6 space-y-3 border-t border-[#eeeeee] pt-5">
                <div className="ui-field">
                  <label
                    htmlFor="admin-notes-textarea"
                    className="ui-field__label"
                  >
                    Admin Reply / Internal Notes
                  </label>
                  <textarea
                    id="admin-notes-textarea"
                    rows={4}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Record your reply summary, follow-up action, or internal skincare advice notes..."
                    className="w-full rounded-[10px] border border-[#dddddd] bg-white p-3 text-sm text-[#111111]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isUpdating}
                    aria-busy={isUpdating}
                    onClick={() =>
                      void patchMessage(
                        selectedMessage.id,
                        { status: "replied", adminNotes: notesDraft.trim() },
                        "Saved notes and marked message as Replied.",
                      )
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#111111] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#7c184a] disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Save Notes &amp; Mark Replied</span>
                  </button>

                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() =>
                      void patchMessage(
                        selectedMessage.id,
                        { adminNotes: notesDraft.trim() },
                        "Saved internal notes.",
                      )
                    }
                    className="inline-flex min-h-[44px] items-center rounded-full border border-[#dddddd] bg-white px-5 text-sm font-semibold text-[#111111] hover:border-[#111111] disabled:opacity-50"
                  >
                    Save Notes
                  </button>
                </div>
              </div>
            </article>
          ) : (
            <div className="flex min-h-[320px] flex-col items-center justify-center rounded-[12px] border border-dashed border-[#dddddd] bg-[#fafafa] p-8 text-center">
              <Mail
                className="mb-2 h-7 w-7 text-[#666666]"
                aria-hidden="true"
              />
              <p className="text-lg font-semibold text-[#111111]">
                Select a message
              </p>
              <p className="mt-1 text-sm text-[#666666]">
                Choose a customer inquiry from the inbox to read details, reply,
                or update its status.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal (Native <dialog>) */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-message-title"
        className="ui-dialog mx-auto my-auto max-w-md rounded-[14px] border border-[#eeeeee] bg-white"
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => {
          if (deleteDialogRef.current) {
            deleteDialogRef.current.returnValue = "";
          }
        }}
      >
        <h2
          id="delete-message-title"
          className="text-xl font-semibold text-[#111111]"
        >
          Delete Customer Message?
        </h2>
        <p className="mt-2 text-sm text-[#666666]">
          Are you sure you want to permanently delete the message from{" "}
          <strong className="text-[#111111]">
            {selectedMessage?.customerName}
          </strong>
          ? This action cannot be undone.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => deleteDialogRef.current?.close()}
            disabled={isDeleting}
            className="inline-flex min-h-[44px] items-center rounded-full border border-[#dddddd] bg-white px-5 text-sm font-semibold text-[#111111] hover:border-[#111111]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={isDeleting}
            aria-busy={isDeleting}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#a12535] px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>{isDeleting ? "Deleting..." : "Delete Message"}</span>
          </button>
        </div>
      </dialog>
    </div>
  );
}
