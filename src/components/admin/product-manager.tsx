"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  AlertCircle,
} from "lucide-react";
import {
  CONCERN_LABELS,
  type Product,
  type ProductConcern,
} from "@/lib/data/products";
import { formatPrice } from "@/lib/utils";

const CATEGORIES = [
  "Body Care",
  "Moisturisers",
  "Cleansers",
  "Treatments",
  "Skincare",
] as const;

const STOCK_STATUS_OPTIONS: Array<{
  value: Product["stockStatus"];
  label: string;
}> = [
  { value: "in-stock", label: "In Stock" },
  { value: "low", label: "Low Stock" },
  { value: "out-of-stock", label: "Out of Stock" },
];

const BADGE_OPTIONS = [
  { value: "none", label: "None" },
  { value: "bestseller", label: "Bestseller" },
  { value: "new", label: "New" },
  { value: "limited", label: "Limited" },
] as const;

const PRESET_IMAGES = [
  { src: "/images/products/product-1.jpeg", label: "Product 1" },
  { src: "/images/products/product-2.jpeg", label: "Product 2" },
  { src: "/images/products/product-3.jpeg", label: "Product 3" },
  { src: "/images/products/product-4.jpeg", label: "Product 4" },
  { src: "/images/products/product-5.jpeg", label: "Product 5" },
  { src: "/images/products/product-6.jpeg", label: "Product 6" },
  { src: "/brand/fynnestlady-logo.jpeg", label: "Brand Logo" },
];

const CONCERN_ENTRIES = Object.entries(CONCERN_LABELS) as Array<
  [ProductConcern, string]
>;

type BadgeFormValue = "none" | "bestseller" | "new" | "limited";

interface ProductFormState {
  name: string;
  subtitle: string;
  category: string;
  priceGhs: string;
  size: string;
  stock: string;
  stockStatus: Product["stockStatus"];
  badge: BadgeFormValue;
  image: string;
  description: string;
  concerns: ProductConcern[];
  benefitsText: string;
  keyIngredientsText: string;
  howToUseText: string;
  warnings: string;
  delivery: string;
}

function createEmptyForm(): ProductFormState {
  return {
    name: "",
    subtitle: "",
    category: "Body Care",
    priceGhs: "",
    size: "250 ml",
    stock: "20",
    stockStatus: "in-stock",
    badge: "none",
    image: "/images/products/product-1.jpeg",
    description: "",
    concerns: ["radiance"],
    benefitsText: "",
    keyIngredientsText: "",
    howToUseText: "",
    warnings:
      "For external use only. Avoid direct contact with eyes. Patch test before first use.",
    delivery: "Available for nationwide delivery across Ghana.",
  };
}

function productToForm(product: Product): ProductFormState {
  const defaultVariant = product.variants[0];
  const majorPrice =
    Number.isInteger(product.price) && product.price >= 1000
      ? product.price / 100
      : product.price;

  return {
    name: product.name,
    subtitle: product.subtitle ?? "",
    category: product.category || "Skincare",
    priceGhs: majorPrice.toFixed(2),
    size: defaultVariant?.size ?? "250 ml",
    stock: String(defaultVariant?.stock ?? 20),
    stockStatus: product.stockStatus,
    badge: product.badge ?? "none",
    image: product.image || "/images/products/product-1.jpeg",
    description: product.description ?? "",
    concerns: product.concerns ?? [],
    benefitsText: (product.benefits ?? []).join("\n"),
    keyIngredientsText: (product.keyIngredients ?? []).join(", "),
    howToUseText: (product.howToUse ?? []).join("\n"),
    warnings: Array.isArray(product.warnings)
      ? product.warnings.join("\n")
      : (product.warnings ?? ""),
    delivery:
      product.delivery ?? "Available for nationwide delivery across Ghana.",
  };
}

function getStockPillClasses(status: Product["stockStatus"]): string {
  switch (status) {
    case "in-stock":
      return "bg-[#e7f3ec] text-[var(--success)] border-[#b9dfc9]";
    case "low":
      return "bg-[var(--accent-soft)] text-[var(--accent)] border-[#e3cfa2]";
    case "out-of-stock":
      return "bg-[#fbecee] text-[var(--danger)] border-[#eabac2]";
  }
}

function getStockLabel(status: Product["stockStatus"]): string {
  switch (status) {
    case "in-stock":
      return "In Stock";
    case "low":
      return "Low Stock";
    case "out-of-stock":
      return "Out of Stock";
  }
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

interface ProductManagerProps {
  products: Product[];
  onProductsChange: Dispatch<SetStateAction<Product[]>>;
}

export function ProductManager({
  products,
  onProductsChange,
}: ProductManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");

  const [toast, setToast] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formState, setFormState] = useState<ProductFormState>(createEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [updatingStockId, setUpdatingStockId] = useState<string | null>(null);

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

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (categoryFilter !== "all" && product.category !== categoryFilter) {
        return false;
      }
      if (stockFilter !== "all" && product.stockStatus !== stockFilter) {
        return false;
      }
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        (product.subtitle ?? "").toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.keyIngredients.some((ing) => ing.toLowerCase().includes(q))
      );
    });
  }, [products, searchQuery, categoryFilter, stockFilter]);

  function openCreateDialog() {
    setEditingProduct(null);
    setFormState(createEmptyForm());
    setFormError(null);
    formDialogRef.current?.showModal();
  }

  function openEditDialog(product: Product) {
    setEditingProduct(product);
    setFormState(productToForm(product));
    setFormError(null);
    formDialogRef.current?.showModal();
  }

  function closeFormDialog() {
    formDialogRef.current?.close();
  }

  function openDeleteDialog(product: Product) {
    setDeletingProduct(product);
    deleteDialogRef.current?.showModal();
  }

  function closeDeleteDialog() {
    deleteDialogRef.current?.close();
  }

  function toggleConcern(concern: ProductConcern) {
    setFormState((prev) => ({
      ...prev,
      concerns: prev.concerns.includes(concern)
        ? prev.concerns.filter((c) => c !== concern)
        : [...prev.concerns, concern],
    }));
  }

  async function handleQuickStockChange(
    product: Product,
    nextStatus: Product["stockStatus"],
  ) {
    if (product.stockStatus === nextStatus) return;
    setUpdatingStockId(product.id);
    setToast(null);

    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stockStatus: nextStatus }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not update stock status.",
        );
      }

      const updated: Product = data.product ?? {
        ...product,
        stockStatus: nextStatus,
      };
      onProductsChange((prev) =>
        prev.map((item) => (item.id === product.id ? updated : item)),
      );
      setToast({
        tone: "success",
        text: `Updated "${product.name}" to ${getStockLabel(nextStatus)}.`,
      });
    } catch (error) {
      setToast({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Failed to update stock status.",
      });
    } finally {
      setUpdatingStockId(null);
    }
  }

  async function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const trimmedName = formState.name.trim();
    if (trimmedName.length < 2) {
      setFormError("Please enter a product name (at least 2 characters).");
      return;
    }

    const parsedGhs = Number.parseFloat(formState.priceGhs);
    if (!Number.isFinite(parsedGhs) || parsedGhs <= 0) {
      setFormError("Please enter a valid price in GH₵ greater than 0.");
      return;
    }

    const parsedStock = Number.parseInt(formState.stock, 10);
    const safeStock =
      Number.isFinite(parsedStock) && parsedStock >= 0 ? parsedStock : 0;

    const priceMinor = Math.round(parsedGhs * 100);
    const size = formState.size.trim() || "Standard";

    const benefits = formState.benefitsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const keyIngredients = formState.keyIngredientsText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const howToUse = formState.howToUseText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const existingVariant = editingProduct?.variants[0];
    const variantPayload = {
      id:
        existingVariant?.id ??
        `var-${trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      sku:
        existingVariant?.sku ??
        `FL-${trimmedName
          .replace(/[^a-zA-Z0-9]/g, "")
          .slice(0, 6)
          .toUpperCase()}`,
      name: `${trimmedName} — ${size}`,
      size,
      price: priceMinor,
      stock: safeStock,
    };

    const nextVariants =
      editingProduct && editingProduct.variants.length > 1
        ? [variantPayload, ...editingProduct.variants.slice(1)]
        : [variantPayload];

    const payload = {
      name: trimmedName,
      subtitle: formState.subtitle.trim() || undefined,
      category: formState.category,
      price: priceMinor,
      size,
      stock: safeStock,
      stockStatus: formState.stockStatus,
      badge: formState.badge === "none" ? undefined : formState.badge,
      image: formState.image.trim() || "/images/products/product-1.jpeg",
      description: formState.description.trim(),
      concerns: formState.concerns,
      skinTypes: editingProduct?.skinTypes ?? ["all"],
      benefits,
      keyIngredients,
      howToUse,
      warnings: formState.warnings.trim(),
      delivery:
        formState.delivery.trim() ||
        "Available for nationwide delivery across Ghana.",
      variants: nextVariants,
    };

    setIsSaving(true);
    setToast(null);

    try {
      const endpoint = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : "/api/admin/products";
      const method = editingProduct ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingProduct && formState.badge === "none"
            ? { ...payload, badge: null }
            : payload,
        ),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not save product listing.",
        );
      }

      const savedProduct: Product = data.product ?? data;

      if (editingProduct) {
        onProductsChange((prev) =>
          prev.map((item) =>
            item.id === editingProduct.id ? savedProduct : item,
          ),
        );
        setToast({
          tone: "success",
          text: `Saved changes to "${savedProduct.name}".`,
        });
      } else {
        onProductsChange((prev) => [savedProduct, ...prev]);
        setToast({
          tone: "success",
          text: `Created new listing "${savedProduct.name}".`,
        });
      }

      closeFormDialog();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingProduct) return;
    setIsDeleting(true);
    setToast(null);

    try {
      const response = await fetch(`/api/admin/products/${deletingProduct.id}`, {
        method: "DELETE",
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not delete product listing.",
        );
      }

      onProductsChange((prev) =>
        prev.filter((item) => item.id !== deletingProduct.id),
      );
      setToast({
        tone: "success",
        text: `Deleted "${deletingProduct.name}" from the catalogue.`,
      });
      closeDeleteDialog();
    } catch (error) {
      setToast({
        tone: "error",
        text:
          error instanceof Error
            ? error.message
            : "Failed to delete listing.",
      });
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <label htmlFor="admin-product-search" className="sr-only">
              Search product listings
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]"
              aria-hidden="true"
            />
            <input
              id="admin-product-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, category, ingredient..."
              className="ui-field__input pl-9 text-sm"
            />
          </div>

          <div>
            <label htmlFor="admin-category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="admin-category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="ui-field__input text-sm"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admin-stock-filter" className="sr-only">
              Filter by stock status
            </label>
            <select
              id="admin-stock-filter"
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value)}
              className="ui-field__input text-sm"
            >
              <option value="all">All Stock Statuses</option>
              {STOCK_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateDialog}
          className="ui-button shrink-0 text-sm"
          data-variant="primary"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add New Listing
        </button>
      </div>

      {/* Feedback Banner */}
      {toast ? (
        <div
          role={toast.tone === "error" ? "alert" : "status"}
          className="ui-alert flex items-center justify-between gap-3 rounded-[var(--radius-sm)] text-sm"
          data-tone={toast.tone}
        >
          <div className="flex items-center gap-2.5">
            {toast.tone === "success" ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[var(--success)]"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="h-4 w-4 shrink-0 text-[var(--danger)]"
                aria-hidden="true"
              />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted-foreground)] hover:bg-[var(--surface)] hover:text-[var(--foreground)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="ui-empty">
          <p className="font-display text-xl text-[var(--foreground)]">
            No matching listings
          </p>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Try clearing your search or filters, or add a new skincare product
            to the catalogue.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {(searchQuery || categoryFilter !== "all" || stockFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCategoryFilter("all");
                  setStockFilter("all");
                }}
                className="ui-button text-sm"
                data-variant="secondary"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={openCreateDialog}
              className="ui-button text-sm"
              data-variant="primary"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add New Listing
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-[var(--radius-md)] border border-[var(--hairline)] md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[var(--surface-muted)] text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Product
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Price
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Stock Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Badge
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline)] bg-[var(--surface-panel)]">
                {filteredProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="transition-colors hover:bg-[var(--background)]"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--hairline)] bg-[var(--surface-muted)]">
                          <Image
                            src={product.image}
                            alt={product.name}
                            width={56}
                            height={56}
                            unoptimized
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-bold text-[var(--foreground)]">
                              {product.name}
                            </p>
                            <Link
                              href={`/shop/${product.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`View ${product.name} in shop`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded text-[var(--muted-foreground)] hover:text-[var(--primary)]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                          {product.subtitle ? (
                            <p className="truncate text-xs text-[var(--muted-foreground)]">
                              {product.subtitle}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[var(--foreground)]">
                      {product.category}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-bold text-[var(--foreground)]">
                      {formatPrice(product.price)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1.5">
                        <span
                          className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStockPillClasses(product.stockStatus)}`}
                        >
                          {getStockLabel(product.stockStatus)}
                        </span>
                        <label
                          htmlFor={`stock-${product.id}`}
                          className="sr-only"
                        >
                          Change stock status for {product.name}
                        </label>
                        <select
                          id={`stock-${product.id}`}
                          value={product.stockStatus}
                          disabled={updatingStockId === product.id}
                          onChange={(e) =>
                            handleQuickStockChange(
                              product,
                              e.target.value as Product["stockStatus"],
                            )
                          }
                          className="min-h-[36px] rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs text-[var(--foreground)]"
                        >
                          {STOCK_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      {product.badge ? (
                        <span className="ui-badge capitalize">
                          {product.badge}
                        </span>
                      ) : (
                        <span className="text-xs text-[var(--muted-foreground)]">
                          —
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditDialog(product)}
                          className="ui-button px-3 py-2 text-xs"
                          data-variant="secondary"
                          aria-label={`Edit ${product.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteDialog(product)}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--danger)]/40 bg-transparent px-3 py-2 text-xs font-bold text-[var(--danger)] transition-colors hover:bg-[#fbecee]"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="rounded-[var(--radius-md)] border border-[var(--hairline)] bg-[var(--surface-panel)] p-4 shadow-sm"
              >
                <div className="flex gap-3">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-[var(--hairline)] bg-[var(--surface-muted)]">
                    <Image
                      src={product.image}
                      alt={product.name}
                      width={64}
                      height={64}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-[var(--foreground)]">
                        {product.name}
                      </h3>
                      <span className="shrink-0 font-bold text-[var(--primary)]">
                        {formatPrice(product.price)}
                      </span>
                    </div>
                    {product.subtitle ? (
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">
                        {product.subtitle}
                      </p>
                    ) : null}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="ui-badge">{product.category}</span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStockPillClasses(product.stockStatus)}`}
                      >
                        {getStockLabel(product.stockStatus)}
                      </span>
                      {product.badge ? (
                        <span className="ui-badge capitalize">
                          {product.badge}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-2 border-t border-[var(--hairline)] pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`mobile-stock-${product.id}`}
                      className="text-xs font-bold text-[var(--muted-foreground)]"
                    >
                      Quick Stock
                    </label>
                    <select
                      id={`mobile-stock-${product.id}`}
                      value={product.stockStatus}
                      disabled={updatingStockId === product.id}
                      onChange={(e) =>
                        handleQuickStockChange(
                          product,
                          e.target.value as Product["stockStatus"],
                        )
                      }
                      className="min-h-[44px] rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--foreground)]"
                    >
                      {STOCK_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openEditDialog(product)}
                      className="ui-button text-xs"
                      data-variant="secondary"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteDialog(product)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--danger)]/40 px-3 text-xs font-bold text-[var(--danger)] hover:bg-[#fbecee]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {/* Create / Edit Listing Modal (Native <dialog>) */}
      <dialog
        ref={formDialogRef}
        aria-labelledby="product-dialog-title"
        className="ui-dialog mx-auto my-auto max-w-2xl bg-[var(--surface)] p-0"
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => {
          if (formDialogRef.current) {
            formDialogRef.current.returnValue = "";
          }
          setFormError(null);
        }}
      >
        <div className="flex items-center justify-between border-b border-[var(--hairline)] px-6 py-4">
          <div>
            <p className="home-eyebrow mb-0.5">
              {editingProduct ? "Edit Listing" : "New Catalogue Item"}
            </p>
            <h2
              id="product-dialog-title"
              className="font-display text-2xl text-[var(--foreground)]"
            >
              {editingProduct ? editingProduct.name : "Add New Listing"}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeFormDialog}
            aria-label="Close listing form"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-sm)] text-[var(--muted-foreground)] hover:bg-[var(--surface-muted)] hover:text-[var(--foreground)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-5 p-6">
          {formError ? (
            <div role="alert" className="ui-alert text-sm" data-tone="error">
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="ui-field sm:col-span-2">
              <label htmlFor="prod-name" className="ui-field__label">
                Product Name *
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={formState.name}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. Eden Bliss Deluxe Soap"
                className="ui-field__input"
              />
            </div>

            <div className="ui-field sm:col-span-2">
              <label htmlFor="prod-subtitle" className="ui-field__label">
                Subtitle
              </label>
              <input
                id="prod-subtitle"
                type="text"
                value={formState.subtitle}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    subtitle: e.target.value,
                  }))
                }
                placeholder="e.g. Handmade Herbal Soap Blend | 500 ml"
                className="ui-field__input"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="prod-category" className="ui-field__label">
                Category
              </label>
              <select
                id="prod-category"
                value={formState.category}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    category: e.target.value,
                  }))
                }
                className="ui-field__input"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="ui-field">
              <label htmlFor="prod-price" className="ui-field__label">
                Price (GH₵) *
              </label>
              <input
                id="prod-price"
                type="number"
                required
                min="0.01"
                step="0.01"
                value={formState.priceGhs}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    priceGhs: e.target.value,
                  }))
                }
                placeholder="280.00"
                className="ui-field__input"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="prod-size" className="ui-field__label">
                Size
              </label>
              <input
                id="prod-size"
                type="text"
                value={formState.size}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, size: e.target.value }))
                }
                placeholder="500 ml"
                className="ui-field__input"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="prod-stock-qty" className="ui-field__label">
                Stock Quantity
              </label>
              <input
                id="prod-stock-qty"
                type="number"
                min="0"
                step="1"
                value={formState.stock}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, stock: e.target.value }))
                }
                className="ui-field__input"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="prod-stock-status" className="ui-field__label">
                Stock Status
              </label>
              <select
                id="prod-stock-status"
                value={formState.stockStatus}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    stockStatus: e.target.value as Product["stockStatus"],
                  }))
                }
                className="ui-field__input"
              >
                {STOCK_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ui-field">
              <label htmlFor="prod-badge" className="ui-field__label">
                Badge
              </label>
              <select
                id="prod-badge"
                value={formState.badge}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    badge: e.target.value as BadgeFormValue,
                  }))
                }
                className="ui-field__input"
              >
                {BADGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Image Picker */}
          <fieldset className="space-y-2.5 rounded-[var(--radius-md)] border border-[var(--hairline)] bg-[var(--background)] p-4">
            <legend className="px-1 text-sm font-bold text-[var(--foreground)]">
              Product Image
            </legend>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {PRESET_IMAGES.map((img) => {
                const selected = formState.image === img.src;
                return (
                  <button
                    key={img.src}
                    type="button"
                    onClick={() =>
                      setFormState((prev) => ({ ...prev, image: img.src }))
                    }
                    aria-pressed={selected}
                    title={img.label}
                    className={`relative aspect-square overflow-hidden rounded-[var(--radius-sm)] border-2 transition-all ${
                      selected
                        ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/30"
                        : "border-[var(--border)] hover:border-[var(--foreground)]"
                    }`}
                  >
                    <Image
                      src={img.src}
                      alt={img.label}
                      width={72}
                      height={72}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
            <div className="ui-field">
              <label htmlFor="prod-image-path" className="ui-field__label">
                Custom Image Path or URL
              </label>
              <input
                id="prod-image-path"
                type="text"
                value={formState.image}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, image: e.target.value }))
                }
                placeholder="/images/products/product-1.jpeg"
                className="ui-field__input text-sm"
              />
            </div>
          </fieldset>

          {/* Description */}
          <div className="ui-field">
            <label htmlFor="prod-description" className="ui-field__label">
              Description
            </label>
            <textarea
              id="prod-description"
              rows={3}
              value={formState.description}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Describe the formula, feel, and skincare goals..."
              className="ui-field__input"
            />
          </div>

          {/* Concerns */}
          <fieldset className="space-y-2">
            <legend className="ui-field__label">Skin Concerns</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CONCERN_ENTRIES.map(([value, label]) => {
                const checked = formState.concerns.includes(value);
                return (
                  <label
                    key={value}
                    className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] border px-3 py-2 text-sm transition-colors ${
                      checked
                        ? "border-[var(--primary)] bg-[var(--primary-soft)] font-semibold text-[var(--primary)]"
                        : "border-[var(--border)] bg-[var(--surface-panel)] text-[var(--foreground)]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleConcern(value)}
                      className="h-4 w-4 accent-[var(--primary)]"
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Benefits, Ingredients, How to Use */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="ui-field">
              <label htmlFor="prod-benefits" className="ui-field__label">
                Benefits (one per line)
              </label>
              <textarea
                id="prod-benefits"
                rows={3}
                value={formState.benefitsText}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    benefitsText: e.target.value,
                  }))
                }
                placeholder={"Supports smoother-looking skin.\nTargets dark spots."}
                className="ui-field__input text-sm"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="prod-how-to-use" className="ui-field__label">
                How to Use (one step per line)
              </label>
              <textarea
                id="prod-how-to-use"
                rows={3}
                value={formState.howToUseText}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    howToUseText: e.target.value,
                  }))
                }
                placeholder={"Apply to damp skin.\nRinse with lukewarm water."}
                className="ui-field__input text-sm"
              />
            </div>
          </div>

          <div className="ui-field">
            <label htmlFor="prod-ingredients" className="ui-field__label">
              Key Ingredients (comma-separated)
            </label>
            <input
              id="prod-ingredients"
              type="text"
              value={formState.keyIngredientsText}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  keyIngredientsText: e.target.value,
                }))
              }
              placeholder="Kojic acid, Licorice, Honey, Vitamin E"
              className="ui-field__input text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="ui-field">
              <label htmlFor="prod-warnings" className="ui-field__label">
                Warnings
              </label>
              <textarea
                id="prod-warnings"
                rows={2}
                value={formState.warnings}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    warnings: e.target.value,
                  }))
                }
                className="ui-field__input text-sm"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="prod-delivery" className="ui-field__label">
                Delivery Note
              </label>
              <input
                id="prod-delivery"
                type="text"
                value={formState.delivery}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    delivery: e.target.value,
                  }))
                }
                className="ui-field__input text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--hairline)] pt-4">
            <button
              type="button"
              onClick={closeFormDialog}
              className="ui-button text-sm"
              data-variant="quiet"
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="ui-button text-sm"
              data-variant="primary"
              disabled={isSaving}
              aria-busy={isSaving}
            >
              {isSaving
                ? "Saving..."
                : editingProduct
                  ? "Save Changes"
                  : "Create Listing"}
            </button>
          </div>
        </form>
      </dialog>

      {/* Delete Confirmation Modal (Native <dialog>) */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-product-title"
        className="ui-dialog mx-auto my-auto max-w-md bg-[var(--surface)]"
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => {
          if (deleteDialogRef.current) {
            deleteDialogRef.current.returnValue = "";
          }
          setDeletingProduct(null);
        }}
      >
        <h2
          id="delete-product-title"
          className="font-display text-2xl text-[var(--foreground)]"
        >
          Delete Product Listing?
        </h2>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          Are you sure you want to permanently remove{" "}
          <strong className="text-[var(--foreground)]">
            {deletingProduct?.name}
          </strong>{" "}
          from the Fynnestlady catalogue? This action cannot be undone.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={closeDeleteDialog}
            className="ui-button text-sm"
            data-variant="secondary"
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={isDeleting}
            aria-busy={isDeleting}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-[var(--danger)] px-5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {isDeleting ? "Deleting..." : "Delete Listing"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
