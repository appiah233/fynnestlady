"use client";

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import Image from "next/image";
import { protectedPhotoSrc } from "@/lib/data/catalogue-images";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Pencil,
  Percent,
  Plus,
  RotateCcw,
  Sliders,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type { Product } from "@/lib/data/products";
import {
  isDiscountExpired,
  type DiscountRule,
  type DiscountScope,
  type DiscountType,
} from "@/lib/data/discounts";
import { formatPrice } from "@/lib/utils";

const CATEGORIES = [
  "Body Care",
  "Moisturisers",
  "Cleansers",
  "Treatments",
  "Skincare",
] as const;

const QUICK_SALE_PRESETS = [10, 15, 20, 25] as const;

interface DiscountFormState {
  code: string;
  title: string;
  description: string;
  type: DiscountType;
  valueInput: string;
  scope: DiscountScope;
  targetCategory: string;
  targetProductId: string;
  minSubtotalGhs: string;
  expiresAtDate: string;
  active: boolean;
}

function createEmptyDiscountForm(products: Product[]): DiscountFormState {
  return {
    code: "",
    title: "",
    description: "",
    type: "percentage",
    valueInput: "10",
    scope: "all",
    targetCategory: CATEGORIES[0],
    targetProductId: products[0]?.id ?? "",
    minSubtotalGhs: "",
    expiresAtDate: "",
    active: true,
  };
}

function discountToForm(
  rule: DiscountRule,
  products: Product[],
): DiscountFormState {
  const valueDisplay =
    rule.type === "fixed" ? (rule.value / 100).toFixed(2) : String(rule.value);
  const minSubDisplay =
    typeof rule.minSubtotalMinor === "number" && rule.minSubtotalMinor > 0
      ? (rule.minSubtotalMinor / 100).toFixed(2)
      : "";
  const dateDisplay = rule.expiresAt ? rule.expiresAt.slice(0, 10) : "";

  return {
    code: rule.code,
    title: rule.title,
    description: rule.description ?? "",
    type: rule.type,
    valueInput: valueDisplay,
    scope: rule.scope,
    targetCategory: rule.targetCategory ?? CATEGORIES[0],
    targetProductId: rule.targetProductId ?? products[0]?.id ?? "",
    minSubtotalGhs: minSubDisplay,
    expiresAtDate: dateDisplay,
    active: rule.active,
  };
}

function formatDiscountValueBadge(rule: DiscountRule): string {
  if (rule.type === "percentage") {
    return `${rule.value}% OFF`;
  }
  return `${formatPrice(rule.value)} OFF`;
}

function formatScopeLabel(rule: DiscountRule, products: Product[]): string {
  if (rule.scope === "all") return "Storewide";
  if (rule.scope === "category") {
    return `Category: ${rule.targetCategory ?? "Selected"}`;
  }
  const prod = products.find((p) => p.id === rule.targetProductId);
  return `Product: ${prod?.name ?? rule.targetProductId ?? "Selected"}`;
}

function formatExpiry(iso?: string): string {
  if (!iso) return "No expiry";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GH", { dateStyle: "medium" }).format(
    parsed,
  );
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

interface DiscountManagerProps {
  discounts: DiscountRule[];
  onDiscountsChange: Dispatch<SetStateAction<DiscountRule[]>>;
  products: Product[];
  onProductsChange: Dispatch<SetStateAction<Product[]>>;
}

export function DiscountManager({
  discounts,
  onDiscountsChange,
  products,
  onProductsChange,
}: DiscountManagerProps) {
  const [toast, setToast] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const [editingRule, setEditingRule] = useState<DiscountRule | null>(null);
  const [formState, setFormState] = useState<DiscountFormState>(() =>
    createEmptyDiscountForm(products),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [deletingRule, setDeletingRule] = useState<DiscountRule | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [markdownPercentByProduct, setMarkdownPercentByProduct] = useState<
    Record<string, string>
  >({});
  const [updatingProductId, setUpdatingProductId] = useState<string | null>(
    null,
  );

  const formDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const cleanForm = attachLightDismissFallback(formDialogRef.current);
    const cleanDelete = attachLightDismissFallback(deleteDialogRef.current);
    return () => {
      cleanForm();
      cleanDelete();
    };
  }, []);

  function openCreateDialog() {
    setEditingRule(null);
    setFormState(createEmptyDiscountForm(products));
    setFormError(null);
    formDialogRef.current?.showModal();
  }

  function openEditDialog(rule: DiscountRule) {
    setEditingRule(rule);
    setFormState(discountToForm(rule, products));
    setFormError(null);
    formDialogRef.current?.showModal();
  }

  function closeFormDialog() {
    formDialogRef.current?.close();
  }

  function openDeleteDialog(rule: DiscountRule) {
    setDeletingRule(rule);
    deleteDialogRef.current?.showModal();
  }

  function closeDeleteDialog() {
    deleteDialogRef.current?.close();
  }

  async function handleCopyCode(rule: DiscountRule) {
    try {
      await navigator.clipboard.writeText(rule.code);
      setCopiedId(rule.id);
      setTimeout(() => {
        setCopiedId((current) => (current === rule.id ? null : current));
      }, 1800);
    } catch {
      setToast({
        tone: "error",
        text: `Copy manually: ${rule.code}`,
      });
    }
  }

  async function handleToggleActive(rule: DiscountRule) {
    setTogglingId(rule.id);
    setToast(null);
    const nextActive = !rule.active;

    try {
      const response = await fetch(`/api/admin/discounts/${rule.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: nextActive }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not update discount status.",
        );
      }

      const updated: DiscountRule = data.discount ?? {
        ...rule,
        active: nextActive,
      };
      onDiscountsChange((prev) =>
        prev.map((item) => (item.id === rule.id ? updated : item)),
      );
      setToast({
        tone: "success",
        text: `Promo code "${rule.code}" is now ${nextActive ? "Active" : "Paused"}.`,
      });
    } catch (error) {
      setToast({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Failed to toggle discount.",
      });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const normalizedCode = formState.code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{3,24}$/.test(normalizedCode)) {
      setFormError(
        "Promo code must be 3–24 characters using letters, numbers, '-' or '_'.",
      );
      return;
    }

    const trimmedTitle = formState.title.trim();
    if (trimmedTitle.length < 2) {
      setFormError("Please enter a promo title (at least 2 characters).");
      return;
    }

    const parsedVal = Number.parseFloat(formState.valueInput);
    if (!Number.isFinite(parsedVal) || parsedVal <= 0) {
      setFormError("Please enter a valid positive discount value.");
      return;
    }

    let finalValue: number;
    if (formState.type === "percentage") {
      finalValue = Math.round(parsedVal);
      if (finalValue < 1 || finalValue > 90) {
        setFormError("Percentage discount must be between 1% and 90%.");
        return;
      }
    } else {
      finalValue = Math.round(parsedVal * 100);
      if (finalValue < 100) {
        setFormError("Fixed discount must be at least GH₵1.00.");
        return;
      }
    }

    let minSubtotalMinor: number | null | undefined = undefined;
    if (formState.minSubtotalGhs.trim().length > 0) {
      const parsedMin = Number.parseFloat(formState.minSubtotalGhs);
      if (!Number.isFinite(parsedMin) || parsedMin < 0) {
        setFormError("Minimum order subtotal must be a valid GH₵ amount.");
        return;
      }
      minSubtotalMinor = Math.round(parsedMin * 100);
    } else if (editingRule) {
      minSubtotalMinor = null;
    }

    let expiresAt: string | null | undefined = undefined;
    if (formState.expiresAtDate.trim().length > 0) {
      const parsedDate = new Date(`${formState.expiresAtDate.trim()}T23:59:59Z`);
      if (Number.isNaN(parsedDate.getTime())) {
        setFormError("Please enter a valid expiry date.");
        return;
      }
      expiresAt = parsedDate.toISOString();
    } else if (editingRule) {
      expiresAt = null;
    }

    const payload: Record<string, unknown> = {
      code: normalizedCode,
      title: trimmedTitle,
      description: formState.description.trim() || undefined,
      type: formState.type,
      value: finalValue,
      scope: formState.scope,
      active: formState.active,
    };

    if (formState.scope === "category") {
      payload.targetCategory = formState.targetCategory;
    }
    if (formState.scope === "product") {
      payload.targetProductId = formState.targetProductId;
    }
    if (minSubtotalMinor !== undefined) {
      payload.minSubtotalMinor = minSubtotalMinor;
    }
    if (expiresAt !== undefined) {
      payload.expiresAt = expiresAt;
    }

    setIsSaving(true);
    setToast(null);

    try {
      const endpoint = editingRule
        ? `/api/admin/discounts/${editingRule.id}`
        : "/api/admin/discounts";
      const method = editingRule ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not save discount code.",
        );
      }

      const saved: DiscountRule = data.discount ?? data;

      if (editingRule) {
        onDiscountsChange((prev) =>
          prev.map((item) => (item.id === editingRule.id ? saved : item)),
        );
        setToast({
          tone: "success",
          text: `Updated promo code "${saved.code}".`,
        });
      } else {
        onDiscountsChange((prev) => [saved, ...prev]);
        setToast({
          tone: "success",
          text: `Created promo code "${saved.code}".`,
        });
      }

      closeFormDialog();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Failed to save promo code.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingRule) return;
    setIsDeleting(true);
    setToast(null);

    try {
      const response = await fetch(`/api/admin/discounts/${deletingRule.id}`, {
        method: "DELETE",
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not delete discount code.",
        );
      }

      onDiscountsChange((prev) =>
        prev.filter((item) => item.id !== deletingRule.id),
      );
      setToast({
        tone: "success",
        text: `Deleted promo code "${deletingRule.code}".`,
      });
      closeDeleteDialog();
    } catch (error) {
      setToast({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Failed to delete promo code.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  async function handleApplyProductMarkdown(
    product: Product,
    percent: number,
  ) {
    if (!Number.isFinite(percent) || percent < 1 || percent > 90) {
      setToast({
        tone: "error",
        text: "Enter a markdown percentage between 1% and 90%.",
      });
      return;
    }

    setUpdatingProductId(product.id);
    setToast(null);

    // Base original price: if already discounted, compute off compareAtPrice so stacking doesn't compound unintentionally.
    const originalMinor =
      typeof product.compareAtPrice === "number" &&
      product.compareAtPrice > product.price
        ? product.compareAtPrice
        : product.price;

    const discountedMinor = Math.max(
      100,
      Math.round((originalMinor * (100 - percent)) / 100),
    );

    const updatedVariants = product.variants.map((v, idx) =>
      idx === 0
        ? { ...v, price: discountedMinor, compareAtPrice: originalMinor }
        : v,
    );

    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          price: discountedMinor,
          compareAtPrice: originalMinor,
          variants: updatedVariants,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not apply sale markdown.",
        );
      }

      const updated: Product = data.product ?? {
        ...product,
        price: discountedMinor,
        compareAtPrice: originalMinor,
        variants: updatedVariants,
      };
      onProductsChange((prev) =>
        prev.map((item) => (item.id === product.id ? updated : item)),
      );
      setToast({
        tone: "success",
        text: `Applied ${percent}% OFF to "${product.name}" (${formatPrice(discountedMinor)}).`,
      });
    } catch (error) {
      setToast({
        tone: "error",
        text:
          error instanceof Error ? error.message : "Failed to apply markdown.",
      });
    } finally {
      setUpdatingProductId(null);
    }
  }

  async function handleClearProductSale(product: Product) {
    if (
      typeof product.compareAtPrice !== "number" ||
      product.compareAtPrice <= product.price
    ) {
      return;
    }

    setUpdatingProductId(product.id);
    setToast(null);

    const restoredMinor = product.compareAtPrice;
    const updatedVariants = product.variants.map((v, idx) => {
      if (idx !== 0) return v;
      const next = { ...v, price: restoredMinor };
      delete next.compareAtPrice;
      return next;
    });

    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          price: restoredMinor,
          compareAtPrice: null,
          variants: updatedVariants,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not clear product sale.",
        );
      }

      const updated: Product = data.product ?? {
        ...product,
        price: restoredMinor,
        compareAtPrice: undefined,
        variants: updatedVariants,
      };
      onProductsChange((prev) =>
        prev.map((item) => (item.id === product.id ? updated : item)),
      );
      setToast({
        tone: "success",
        text: `Restored "${product.name}" to original price (${formatPrice(restoredMinor)}).`,
      });
    } catch (error) {
      setToast({
        tone: "error",
        text:
          error instanceof Error ? error.message : "Failed to clear sale.",
      });
    } finally {
      setUpdatingProductId(null);
    }
  }

  return (
    <div className="space-y-8">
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

      {/* SECTION 1: Promo & Discount Codes Manager */}
      <section aria-labelledby="promo-codes-heading" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="promo-codes-heading"
              className="text-lg font-semibold text-[#111111]"
            >
              Promo &amp; Discount Codes
            </h2>
            <p className="text-xs text-[#666666]">
              Create checkout promo codes for Ghana &amp; international
              customers with 1-click activation.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateDialog}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c184a]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Discount Code</span>
          </button>
        </div>

        {discounts.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[#dddddd] bg-[#fafafa] px-6 py-10 text-center">
            <Tag
              className="mx-auto mb-2 h-6 w-6 text-[#666666]"
              aria-hidden="true"
            />
            <p className="text-base font-semibold text-[#111111]">
              No promo codes yet
            </p>
            <p className="mt-1 text-xs text-[#666666]">
              Create a percentage or fixed GH₵ promo code to boost seasonal
              sales.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {discounts.map((rule) => {
              const expired = isDiscountExpired(rule);
              const isCopied = copiedId === rule.id;
              return (
                <article
                  key={rule.id}
                  className="flex flex-col justify-between gap-4 rounded-[12px] border border-[#eeeeee] bg-white p-5 transition-colors hover:border-[#dddddd]"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(rule)}
                          title="Copy promo code"
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#dddddd] bg-[#fafafa] px-3 py-1 font-mono text-xs font-bold tracking-wider text-[#111111] transition-colors hover:border-[#111111]"
                        >
                          <span>{rule.code}</span>
                          {isCopied ? (
                            <Check
                              className="h-3.5 w-3.5 text-[#286747]"
                              aria-hidden="true"
                            />
                          ) : (
                            <Copy
                              className="h-3.5 w-3.5 text-[#666666]"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#f7eaf0] px-2.5 py-1 text-xs font-bold text-[#7c184a]">
                          <Percent className="h-3 w-3" aria-hidden="true" />
                          {formatDiscountValueBadge(rule)}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={togglingId === rule.id}
                        onClick={() => void handleToggleActive(rule)}
                        aria-pressed={rule.active}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                          rule.active && !expired
                            ? "border-[#c6e4d2] bg-[#edf7f1] text-[#286747] hover:bg-[#dff1e6]"
                            : "border-[#dddddd] bg-[#f5f5f5] text-[#666666] hover:bg-[#eeeeee]"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            rule.active && !expired
                              ? "bg-[#286747]"
                              : "bg-[#888888]"
                          }`}
                        />
                        <span>
                          {expired
                            ? "Expired"
                            : rule.active
                              ? "Active"
                              : "Paused"}
                        </span>
                      </button>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-[#111111]">
                        {rule.title}
                      </h3>
                      {rule.description ? (
                        <p className="mt-0.5 text-xs text-[#666666]">
                          {rule.description}
                        </p>
                      ) : null}
                    </div>

                    <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#666666]">
                      <div>
                        <dt className="inline font-semibold text-[#111111]">
                          Scope:{" "}
                        </dt>
                        <dd className="inline">
                          {formatScopeLabel(rule, products)}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-[#111111]">
                          Min order:{" "}
                        </dt>
                        <dd className="inline">
                          {rule.minSubtotalMinor && rule.minSubtotalMinor > 0
                            ? formatPrice(rule.minSubtotalMinor)
                            : "None"}
                        </dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-[#111111]">
                          Expires:{" "}
                        </dt>
                        <dd className="inline">
                          {formatExpiry(rule.expiresAt)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#eeeeee] pt-3">
                    <button
                      type="button"
                      onClick={() => openEditDialog(rule)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#dddddd] bg-white px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#111111]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteDialog(rule)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#edc5cb] bg-white px-4 py-2 text-xs font-semibold text-[#a12535] hover:bg-[#fdf1f3]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: Quick Product Sale / Markdown Helper */}
      <section
        aria-labelledby="quick-markdown-heading"
        className="space-y-4 border-t border-[#eeeeee] pt-6"
      >
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5f5f5] text-[#111111]">
            <Sliders className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="quick-markdown-heading"
              className="text-lg font-semibold text-[#111111]"
            >
              Quick Product Sale / Markdown Helper
            </h2>
            <p className="text-xs text-[#666666]">
              Apply an instant percentage markdown to any product listing or
              clear a sale in 1 click. Changes reflect on the storefront
              immediately.
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#eeeeee] rounded-[12px] border border-[#eeeeee] bg-white">
          {products.map((product) => {
            const isDiscounted =
              typeof product.compareAtPrice === "number" &&
              product.compareAtPrice > product.price;
            const currentPct =
              isDiscounted && product.compareAtPrice
                ? Math.round(
                    ((product.compareAtPrice - product.price) /
                      product.compareAtPrice) *
                      100,
                  )
                : null;
            const customVal = markdownPercentByProduct[product.id] ?? "15";
            const busy = updatingProductId === product.id;

            return (
              <div
                key={product.id}
                className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[8px] border border-[#eeeeee] bg-[#f5f5f5]">
                    <Image
                      src={protectedPhotoSrc(product.image)}
                      alt={product.name}
                      width={48}
                      height={48}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#111111]">
                      {product.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#111111]">
                        {formatPrice(product.price)}
                      </span>
                      {isDiscounted && product.compareAtPrice ? (
                        <>
                          <span className="text-[#888888] line-through">
                            {formatPrice(product.compareAtPrice)}
                          </span>
                          <span className="rounded-full bg-[#f7eaf0] px-2 py-0.5 text-[11px] font-bold text-[#7c184a]">
                            {currentPct}% OFF
                          </span>
                        </>
                      ) : (
                        <span className="text-[#888888]">Regular price</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Preset quick buttons */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {QUICK_SALE_PRESETS.map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleApplyProductMarkdown(product, pct)
                        }
                        className="inline-flex min-h-[40px] items-center rounded-full border border-[#dddddd] bg-white px-3 text-xs font-semibold text-[#111111] transition-colors hover:border-[#7c184a] hover:bg-[#fdf6f9] hover:text-[#7c184a] disabled:opacity-50"
                      >
                        -{pct}%
                      </button>
                    ))}
                  </div>

                  {/* Custom % input + Apply */}
                  <div className="flex items-center gap-1.5">
                    <label
                      htmlFor={`custom-pct-${product.id}`}
                      className="sr-only"
                    >
                      Custom percent off for {product.name}
                    </label>
                    <input
                      id={`custom-pct-${product.id}`}
                      type="number"
                      min="1"
                      max="90"
                      value={customVal}
                      onChange={(e) =>
                        setMarkdownPercentByProduct((prev) => ({
                          ...prev,
                          [product.id]: e.target.value,
                        }))
                      }
                      className="min-h-[40px] w-16 rounded-[8px] border border-[#dddddd] bg-white px-2 text-center text-xs text-[#111111]"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleApplyProductMarkdown(
                          product,
                          Number.parseInt(customVal, 10),
                        )
                      }
                      className="inline-flex min-h-[40px] items-center rounded-full bg-[#111111] px-3.5 text-xs font-semibold text-white hover:bg-[#7c184a] disabled:opacity-50"
                    >
                      Apply %
                    </button>
                  </div>

                  {isDiscounted ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleClearProductSale(product)}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[#edc5cb] bg-white px-3.5 text-xs font-semibold text-[#a12535] hover:bg-[#fdf1f3] disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Clear Sale</span>
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Create / Edit Promo Code Modal (Native <dialog>) */}
      <dialog
        ref={formDialogRef}
        aria-labelledby="discount-dialog-title"
        className="ui-dialog mx-auto my-auto max-w-xl rounded-[14px] border border-[#eeeeee] bg-white p-0"
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => {
          if (formDialogRef.current) {
            formDialogRef.current.returnValue = "";
          }
          setFormError(null);
        }}
      >
        <div className="flex items-center justify-between border-b border-[#eeeeee] px-6 py-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7c184a]">
              {editingRule ? "Edit Promo Code" : "New Promo Code"}
            </p>
            <h2
              id="discount-dialog-title"
              className="mt-0.5 text-xl font-semibold text-[#111111]"
            >
              {editingRule ? editingRule.code : "Create Discount Code"}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeFormDialog}
            aria-label="Close discount form"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-[#666666] hover:bg-[#f3f4f6] hover:text-[#111111]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4 p-6">
          {formError ? (
            <div
              role="alert"
              className="rounded-[10px] border border-[#edc5cb] bg-[#fdf1f3] px-4 py-3 text-sm text-[#a12535]"
            >
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="ui-field">
              <label htmlFor="disc-code" className="ui-field__label">
                Promo Code *
              </label>
              <input
                id="disc-code"
                type="text"
                required
                value={formState.code}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    code: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="GLOW10"
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 font-mono text-sm uppercase text-[#111111]"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="disc-title" className="ui-field__label">
                Title *
              </label>
              <input
                id="disc-title"
                type="text"
                required
                value={formState.title}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Welcome Glow 10% Off"
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              />
            </div>

            <div className="ui-field sm:col-span-2">
              <label htmlFor="disc-desc" className="ui-field__label">
                Description
              </label>
              <input
                id="disc-desc"
                type="text"
                value={formState.description}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="Optional note displayed to shoppers or admins"
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="disc-type" className="ui-field__label">
                Discount Type
              </label>
              <select
                id="disc-type"
                value={formState.type}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    type: e.target.value as DiscountType,
                  }))
                }
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (GH₵)</option>
              </select>
            </div>

            <div className="ui-field">
              <label htmlFor="disc-value" className="ui-field__label">
                {formState.type === "percentage"
                  ? "Percentage (1–90%) *"
                  : "Amount Off (GH₵) *"}
              </label>
              <input
                id="disc-value"
                type="number"
                required
                min={formState.type === "percentage" ? "1" : "1"}
                max={formState.type === "percentage" ? "90" : undefined}
                step={formState.type === "percentage" ? "1" : "0.01"}
                value={formState.valueInput}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    valueInput: e.target.value,
                  }))
                }
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="disc-scope" className="ui-field__label">
                Applies To (Scope)
              </label>
              <select
                id="disc-scope"
                value={formState.scope}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    scope: e.target.value as DiscountScope,
                  }))
                }
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              >
                <option value="all">Storewide</option>
                <option value="category">Specific Category</option>
                <option value="product">Specific Product</option>
              </select>
            </div>

            {formState.scope === "category" ? (
              <div className="ui-field">
                <label htmlFor="disc-target-cat" className="ui-field__label">
                  Target Category
                </label>
                <select
                  id="disc-target-cat"
                  value={formState.targetCategory}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      targetCategory: e.target.value,
                    }))
                  }
                  className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            ) : formState.scope === "product" ? (
              <div className="ui-field">
                <label htmlFor="disc-target-prod" className="ui-field__label">
                  Target Product
                </label>
                <select
                  id="disc-target-prod"
                  value={formState.targetProductId}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      targetProductId: e.target.value,
                    }))
                  }
                  className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
                >
                  {products.map((prod) => (
                    <option key={prod.id} value={prod.id}>
                      {prod.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="ui-field">
                <label htmlFor="disc-min-subtotal" className="ui-field__label">
                  Min Order Subtotal (GH₵)
                </label>
                <input
                  id="disc-min-subtotal"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.minSubtotalGhs}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      minSubtotalGhs: e.target.value,
                    }))
                  }
                  placeholder="Optional (e.g. 200.00)"
                  className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
                />
              </div>
            )}

            {formState.scope !== "all" ? (
              <div className="ui-field">
                <label htmlFor="disc-min-subtotal-2" className="ui-field__label">
                  Min Order Subtotal (GH₵)
                </label>
                <input
                  id="disc-min-subtotal-2"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formState.minSubtotalGhs}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      minSubtotalGhs: e.target.value,
                    }))
                  }
                  placeholder="Optional (e.g. 200.00)"
                  className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
                />
              </div>
            ) : null}

            <div className="ui-field">
              <label htmlFor="disc-expires" className="ui-field__label">
                Expiry Date (Optional)
              </label>
              <input
                id="disc-expires"
                type="date"
                value={formState.expiresAtDate}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    expiresAtDate: e.target.value,
                  }))
                }
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              />
            </div>

            <div className="flex items-end">
              <label className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-[10px] border border-[#eeeeee] bg-[#fafafa] px-3.5 text-sm font-semibold text-[#111111]">
                <input
                  type="checkbox"
                  checked={formState.active}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      active: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#7c184a]"
                />
                <span>Active immediately</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#eeeeee] pt-4">
            <button
              type="button"
              onClick={closeFormDialog}
              disabled={isSaving}
              className="inline-flex min-h-[44px] items-center rounded-full border border-[#dddddd] bg-white px-5 text-sm font-semibold text-[#111111] hover:border-[#111111]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className="inline-flex min-h-[44px] items-center rounded-full bg-[#111111] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#7c184a] disabled:opacity-50"
            >
              {isSaving
                ? "Saving..."
                : editingRule
                  ? "Save Changes"
                  : "Create Code"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Delete Confirmation Modal (Native <dialog>) */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-discount-title"
        className="ui-dialog mx-auto my-auto max-w-md rounded-[14px] border border-[#eeeeee] bg-white"
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => {
          if (deleteDialogRef.current) {
            deleteDialogRef.current.returnValue = "";
          }
          setDeletingRule(null);
        }}
      >
        <h2
          id="delete-discount-title"
          className="text-xl font-semibold text-[#111111]"
        >
          Delete Promo Code?
        </h2>
        <p className="mt-2 text-sm text-[#666666]">
          Are you sure you want to delete{" "}
          <strong className="font-mono text-[#111111]">
            {deletingRule?.code}
          </strong>
          ? Customers will no longer be able to apply this code at checkout.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={closeDeleteDialog}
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
            <span>{isDeleting ? "Deleting..." : "Delete Code"}</span>
          </button>
        </div>
      </dialog>
    </div>
  );
}
