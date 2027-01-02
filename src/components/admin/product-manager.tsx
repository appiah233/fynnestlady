"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type DragEvent,
  type FormEvent,
  type SetStateAction,
} from "react";
import Image from "next/image";
import { CATALOGUE_IMAGE_LIMIT, protectedPhotoSrc } from "@/lib/data/catalogue-images";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  Upload,
  X,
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

const DEFAULT_DELIVERY_NOTE =
  "Available for nationwide delivery across Ghana and international shipping worldwide.";

const CONCERN_ENTRIES = Object.entries(CONCERN_LABELS) as Array<
  [ProductConcern, string]
>;

type BadgeFormValue = "none" | "bestseller" | "new" | "limited";

interface ProductFormState {
  name: string;
  subtitle: string;
  category: string;
  priceGhs: string;
  compareAtPriceGhs: string;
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

function minorToMajorGhs(amount: number): number {
  return amount / 100;
}

function computePercentOff(
  priceMinor: number,
  compareAtMinor?: number,
): number | null {
  if (
    typeof compareAtMinor !== "number" ||
    !Number.isFinite(compareAtMinor) ||
    compareAtMinor <= priceMinor ||
    compareAtMinor <= 0
  ) {
    return null;
  }
  return Math.round(((compareAtMinor - priceMinor) / compareAtMinor) * 100);
}

function createEmptyForm(): ProductFormState {
  return {
    name: "",
    subtitle: "",
    category: "Body Care",
    priceGhs: "",
    compareAtPriceGhs: "",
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
    delivery: DEFAULT_DELIVERY_NOTE,
  };
}

function productToForm(product: Product): ProductFormState {
  const defaultVariant = product.variants[0];
  const majorPrice = minorToMajorGhs(product.price);
  const majorCompare =
    typeof product.compareAtPrice === "number" && product.compareAtPrice > 0
      ? minorToMajorGhs(product.compareAtPrice).toFixed(2)
      : "";

  return {
    name: product.name,
    subtitle: product.subtitle ?? "",
    category: product.category || "Skincare",
    priceGhs: majorPrice.toFixed(2),
    compareAtPriceGhs: majorCompare,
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
    delivery: product.delivery ?? DEFAULT_DELIVERY_NOTE,
  };
}

function getStockPillClasses(status: Product["stockStatus"]): string {
  switch (status) {
    case "in-stock":
      return "bg-[#edf7f1] text-[#286747] border-[#c6e4d2]";
    case "low":
      return "bg-[#fdfaf2] text-[#8a651c] border-[#e8d5a8]";
    case "out-of-stock":
      return "bg-[#fdf1f3] text-[#a12535] border-[#edc5cb]";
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
  initialStockFilter?: "all" | "attention";
  onProductsChange: Dispatch<SetStateAction<Product[]>>;
  onEditorStateChange?: (state: "closed" | "editing" | "busy") => void;
}

export function ProductManager({
  products,
  initialStockFilter = "all",
  onProductsChange,
  onEditorStateChange,
}: ProductManagerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState<string>(initialStockFilter);

  const [toast, setToast] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formState, setFormState] = useState<ProductFormState>(createEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [updatingStockId, setUpdatingStockId] = useState<string | null>(null);

  const editorTitleRef = useRef<HTMLHeadingElement>(null);
  const editorErrorRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const addListingRef = useRef<HTMLButtonElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return attachLightDismissFallback(deleteDialogRef.current);
  }, []);

  useEffect(() => {
    if (isEditorOpen) {
      editorTitleRef.current?.focus({ preventScroll: true });
      editorTitleRef.current?.closest("section")?.scrollIntoView({ block: "start", behavior: "instant" });
    } else if (returnFocusRef.current) {
      const previous = returnFocusRef.current;
      (previous.isConnected && previous.getClientRects().length ? previous : addListingRef.current)?.focus();
      returnFocusRef.current = null;
    }
  }, [isEditorOpen]);

  useEffect(() => {
    if (formError) editorErrorRef.current?.focus();
  }, [formError]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (categoryFilter !== "all" && product.category !== categoryFilter) {
        return false;
      }
      if (stockFilter === "attention" ? product.stockStatus === "in-stock" : stockFilter !== "all" && product.stockStatus !== stockFilter) {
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

  const liveDiscountPreview = useMemo(() => {
    const price = Number.parseFloat(formState.priceGhs);
    const compare = Number.parseFloat(formState.compareAtPriceGhs);
    if (!Number.isFinite(price) || !Number.isFinite(compare) || price <= 0) {
      return null;
    }
    if (compare <= price) return null;
    return Math.round(((compare - price) / compare) * 100);
  }, [formState.priceGhs, formState.compareAtPriceGhs]);

  function openCreateEditor(trigger: HTMLElement) {
    returnFocusRef.current = trigger;
    setEditingProduct(null);
    setFormState(createEmptyForm());
    setFormError(null);
    setUploadError(null);
    setIsEditorOpen(true);
    onEditorStateChange?.("editing");
  }

  function openEditEditor(product: Product, trigger: HTMLElement) {
    returnFocusRef.current = trigger;
    setEditingProduct(product);
    setFormState(productToForm(product));
    setFormError(null);
    setUploadError(null);
    setIsEditorOpen(true);
    onEditorStateChange?.("editing");
  }

  function closeEditor() {
    setIsEditorOpen(false);
    setFormError(null);
    setUploadError(null);
    onEditorStateChange?.("closed");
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

  async function uploadImageFile(file: File) {
    if (isUploadingImage || isSaving) return;
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setUploadError("Please upload a JPEG, PNG, or WebP image.");
      return;
    }

    if (file.size > CATALOGUE_IMAGE_LIMIT) {
      setUploadError("Image must be 4 MB or smaller.");
      return;
    }

    setIsUploadingImage(true);
    onEditorStateChange?.("busy");
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Failed to upload product image.",
        );
      }

      const uploadedUrl =
        typeof data.url === "string"
          ? data.url
          : typeof data.path === "string"
            ? data.path
            : null;

      if (!uploadedUrl) {
        throw new Error("Upload succeeded, but no image URL was returned.");
      }

      setFormState((prev) => ({ ...prev, image: uploadedUrl }));
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Image upload failed.",
      );
    } finally {
      setIsUploadingImage(false);
      onEditorStateChange?.("editing");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void uploadImageFile(file);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void uploadImageFile(file);
    }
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
    if (isSaving || isUploadingImage) return;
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

    const priceMinor = Math.round(parsedGhs * 100);

    let compareAtMinor: number | null | undefined = undefined;
    const rawCompare = formState.compareAtPriceGhs.trim();
    if (rawCompare.length > 0) {
      const parsedCompare = Number.parseFloat(rawCompare);
      if (!Number.isFinite(parsedCompare) || parsedCompare <= 0) {
        setFormError(
          "Compare-at price must be a valid GH₵ amount or left blank.",
        );
        return;
      }
      const candidateMinor = Math.round(parsedCompare * 100);
      if (candidateMinor <= priceMinor) {
        setFormError(
          "Compare-at / original price must be greater than the sale price.",
        );
        return;
      }
      compareAtMinor = candidateMinor;
    } else if (editingProduct) {
      compareAtMinor = null;
    }

    const parsedStock = Number.parseInt(formState.stock, 10);
    const safeStock =
      Number.isFinite(parsedStock) && parsedStock >= 0 ? parsedStock : 0;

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
          .toUpperCase()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      name: `${trimmedName} — ${size}`,
      size,
      price: priceMinor,
      ...(typeof compareAtMinor === "number"
        ? { compareAtPrice: compareAtMinor }
        : {}),
      stock: safeStock,
    };

    const nextVariants =
      editingProduct && editingProduct.variants.length > 1
        ? [variantPayload, ...editingProduct.variants.slice(1)]
        : [variantPayload];

    const payload: Record<string, unknown> = {
      name: trimmedName,
      subtitle: formState.subtitle.trim() || undefined,
      category: formState.category,
      price: priceMinor,
      size,
      stock: safeStock,
      stockStatus: formState.stockStatus,
      badge:
        formState.badge === "none"
          ? editingProduct
            ? null
            : undefined
          : formState.badge,
      image: formState.image.trim() || "/images/products/product-1.jpeg",
      description: formState.description.trim(),
      concerns: formState.concerns,
      skinTypes: editingProduct?.skinTypes ?? ["all"],
      benefits,
      keyIngredients,
      howToUse,
      warnings: formState.warnings.trim(),
      delivery: formState.delivery.trim() || DEFAULT_DELIVERY_NOTE,
      variants: nextVariants,
    };

    if (compareAtMinor !== undefined || editingProduct) {
      payload.compareAtPrice = compareAtMinor ?? null;
    }

    setIsSaving(true);
    onEditorStateChange?.("busy");
    setToast(null);

    try {
      const endpoint = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : "/api/admin/products";
      const method = editingProduct ? "PATCH" : "POST";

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

      closeEditor();
    } catch (error) {
      onEditorStateChange?.("editing");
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
    <div className="min-w-0 space-y-5">
      <div hidden={isEditorOpen} className={isEditorOpen ? "hidden" : "space-y-5"}>
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <label htmlFor="admin-product-search" className="sr-only">
              Search product listings
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]"
              aria-hidden="true"
            />
            <input
              id="admin-product-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, category, ingredient..."
              className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white pl-10 pr-3 text-sm text-[#111111] placeholder:text-[#888888] focus:border-[#111111]"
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
              className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3 text-sm text-[#111111]"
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
              className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3 text-sm text-[#111111]"
            >
              <option value="all">All Stock Statuses</option>
              <option value="attention">Needs attention</option>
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
          ref={addListingRef}
          onClick={(event) => openCreateEditor(event.currentTarget)}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#111111] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7c184a]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add New Listing</span>
        </button>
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

      {/* Empty State */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[#dddddd] bg-[#fafafa] px-6 py-12 text-center">
          <p className="text-lg font-semibold text-[#111111]">
            No matching listings
          </p>
          <p className="mt-1 text-sm text-[#666666]">
            Try clearing your search or filters, or add a new skincare product
            to the catalogue.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            {(searchQuery ||
              categoryFilter !== "all" ||
              stockFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setCategoryFilter("all");
                  setStockFilter("all");
                }}
                className="inline-flex min-h-[44px] items-center rounded-full border border-[#dddddd] bg-white px-5 text-sm font-semibold text-[#111111] hover:border-[#111111]"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={(event) => openCreateEditor(event.currentTarget)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#111111] px-5 text-sm font-semibold text-white hover:bg-[#7c184a]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add New Listing</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-[12px] border border-[#eeeeee] md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-[#fafafa] text-[11px] font-bold uppercase tracking-[0.1em] text-[#666666]">
                <tr>
                  <th scope="col" className="px-4 py-3.5">
                    Product
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Pricing &amp; Sale
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Stock Status
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Badge
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeeeee] bg-white">
                {filteredProducts.map((product) => {
                  const percentOff = computePercentOff(
                    product.price,
                    product.compareAtPrice,
                  );
                  return (
                    <tr
                      key={product.id}
                      className="transition-colors hover:bg-[#fafafa]"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[8px] border border-[#eeeeee] bg-[#f5f5f5]">
                            <Image
                              src={protectedPhotoSrc(product.image)}
                              alt={product.name}
                              width={56}
                              height={56}
                              unoptimized
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-semibold text-[#111111]">
                                {product.name}
                              </p>
                              <Link
                                href={`/shop/${product.slug}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`View ${product.name} in shop`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#666666] hover:bg-[#f3f4f6] hover:text-[#7c184a]"
                              >
                                <ExternalLink
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </Link>
                            </div>
                            {product.subtitle ? (
                              <p className="truncate text-xs text-[#666666]">
                                {product.subtitle}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#111111]">
                        {product.category}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#111111]">
                            {formatPrice(product.price)}
                          </span>
                          {percentOff !== null && product.compareAtPrice ? (
                            <>
                              <span className="text-xs text-[#888888] line-through">
                                {formatPrice(product.compareAtPrice)}
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#f7eaf0] px-2 py-0.5 text-[11px] font-bold text-[#7c184a]">
                                <Tag className="h-3 w-3" aria-hidden="true" />
                                {percentOff}% OFF
                              </span>
                            </>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-1.5">
                          <span
                            className={`inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStockPillClasses(product.stockStatus)}`}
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
                            className="min-h-[36px] rounded-[8px] border border-[#dddddd] bg-white px-2 py-1 text-xs text-[#111111]"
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
                          <span className="inline-flex rounded-full bg-[#f3f4f6] px-2.5 py-1 text-xs font-semibold capitalize text-[#111111]">
                            {product.badge}
                          </span>
                        ) : (
                          <span className="text-xs text-[#888888]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={(event) => openEditEditor(product, event.currentTarget)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#dddddd] bg-white px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111]"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteDialog(product)}
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-full border border-[#edc5cb] bg-white px-3.5 py-2 text-xs font-semibold text-[#a12535] transition-colors hover:bg-[#fdf1f3]"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredProducts.map((product) => {
              const percentOff = computePercentOff(
                product.price,
                product.compareAtPrice,
              );
              return (
                <article
                  key={product.id}
                  className="rounded-[12px] border border-[#eeeeee] bg-white p-4"
                >
                  <div className="flex gap-3">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[8px] border border-[#eeeeee] bg-[#f5f5f5]">
                      <Image
                        src={protectedPhotoSrc(product.image)}
                        alt={product.name}
                        width={64}
                        height={64}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-[#111111]">
                        {product.name}
                      </h3>
                      {product.subtitle ? (
                        <p className="mt-0.5 text-xs text-[#666666]">
                          {product.subtitle}
                        </p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#111111]">
                          {formatPrice(product.price)}
                        </span>
                        {percentOff !== null && product.compareAtPrice ? (
                          <>
                            <span className="text-xs text-[#888888] line-through">
                              {formatPrice(product.compareAtPrice)}
                            </span>
                            <span className="rounded-full bg-[#f7eaf0] px-2 py-0.5 text-[11px] font-bold text-[#7c184a]">
                              {percentOff}% OFF
                            </span>
                          </>
                        ) : null}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#f3f4f6] px-2.5 py-0.5 text-xs font-semibold text-[#111111]">
                          {product.category}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStockPillClasses(product.stockStatus)}`}
                        >
                          {getStockLabel(product.stockStatus)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 border-t border-[#eeeeee] pt-3">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`mobile-stock-${product.id}`}
                        className="text-xs font-semibold text-[#666666]"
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
                        className="min-h-[44px] rounded-[8px] border border-[#dddddd] bg-white px-3 text-xs text-[#111111]"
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
                        onClick={(event) => openEditEditor(product, event.currentTarget)}
                        aria-label={`Edit ${product.name}`}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#dddddd] bg-white text-xs font-semibold text-[#111111] hover:border-[#111111]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteDialog(product)}
                        aria-label={`Delete ${product.name}`}
                        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[#edc5cb] px-3 text-xs font-semibold text-[#a12535] hover:bg-[#fdf1f3]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      </div>

      {/* Full-page catalogue editor, within the admin workspace. */}
      {isEditorOpen && (
      <section aria-labelledby="product-editor-title" data-catalogue-editor className="min-w-0 scroll-mt-28">
        <header className="mb-6 border-b border-[#e8e1e5] pb-5">
          <button
            type="button"
            onClick={closeEditor}
            disabled={isSaving || isUploadingImage}
            className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-[#7c184a] hover:bg-[#f8f0f5] disabled:opacity-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to catalogue
          </button>
          <p className="text-xs font-bold uppercase tracking-[0.13em] text-[#7c184a]">
            {editingProduct ? "Edit listing" : "New catalogue item"}
          </p>
          <h2 ref={editorTitleRef} tabIndex={-1} id="product-editor-title"
            className="mt-1 scroll-mt-4 break-words text-2xl font-semibold tracking-tight text-[#111111] sm:text-3xl">
            {editingProduct ? editingProduct.name : "Add New Listing"}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#695b65]">
            Manage product details, pricing, stock, photography and verified product information in one workspace.
          </p>
        </header>

        <form aria-labelledby="product-editor-title" onSubmit={handleFormSubmit} className="min-w-0 space-y-6 [&_input]:scroll-mb-32 [&_input]:scroll-mt-28 [&_select]:scroll-mb-32 [&_select]:scroll-mt-28 [&_textarea]:scroll-mb-32 [&_textarea]:scroll-mt-28">
          {formError ? (
            <div
              ref={editorErrorRef}
              tabIndex={-1}
              role="alert"
              className="scroll-mt-28 rounded-[10px] border border-[#edc5cb] bg-[#fdf1f3] px-4 py-3 text-sm text-[#a12535]"
            >
              {formError}
            </div>
          ) : null}

          <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <section aria-labelledby="listing-details-title" className="min-w-0 rounded-2xl border border-[#e8e1e5] bg-white p-4 sm:p-6">
          <h3 id="listing-details-title" className="mb-1 text-lg font-semibold text-[#111111]">Listing details &amp; pricing</h3>
          <p className="mb-5 text-sm text-[#695b65]">Name, category, prices in GHS and stock availability.</p>
          <div className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2">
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
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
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
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              />
            </div>

            {/* Pricing & Compare-At Discount Row */}
            <div className="ui-field">
              <label htmlFor="prod-price" className="ui-field__label">
                Sale / Selling Price (GH₵) *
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
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              />
            </div>

            <div className="ui-field">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="prod-compare-price" className="ui-field__label">
                  Compare-At / Original Price (GH₵)
                </label>
                {liveDiscountPreview !== null ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f7eaf0] px-2 py-0.5 text-[11px] font-bold text-[#7c184a]">
                    <Tag className="h-3 w-3" aria-hidden="true" />
                    {liveDiscountPreview}% OFF
                  </span>
                ) : null}
              </div>
              <input
                id="prod-compare-price"
                type="number"
                min="0"
                step="0.01"
                value={formState.compareAtPriceGhs}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    compareAtPriceGhs: e.target.value,
                  }))
                }
                placeholder="Optional (e.g. 350.00)"
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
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
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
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
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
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
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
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
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              >
                {STOCK_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="ui-field sm:col-span-2">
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
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              >
                {BADGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          </section>
          {/* Real Product Image Uploader + Quick-Pick Gallery */}
          <section aria-labelledby="listing-photo-title" className="min-w-0 space-y-5 rounded-2xl border border-[#e8e1e5] bg-[#faf8fa] p-4 sm:p-6">
            <div>
              <h3 id="listing-photo-title" className="text-lg font-semibold text-[#111111]">Product photography</h3>
              <p className="mt-1 text-sm text-[#695b65]">Upload or select a shop photograph. New uploads automatically include the fynnestlady.com watermark.</p>
            </div>

            <div className="flex flex-col gap-4 items-start 2xl:flex-row 2xl:items-center">
              {/* Live Preview */}
              <div className="relative aspect-square w-full max-w-48 shrink-0 overflow-hidden rounded-xl border border-[#dddddd] bg-white 2xl:w-36">
                <Image
                  src={protectedPhotoSrc(formState.image || "/images/products/product-1.jpeg")}
                  alt="Selected product preview"
                  width={192}
                  height={192}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={handleDrop}
                className={`flex w-full min-w-0 flex-1 flex-col items-center justify-center rounded-[10px] border-2 border-dashed p-4 text-center transition-colors ${
                  isDraggingFile
                    ? "border-[#7c184a] bg-[#fdf6f9]"
                    : "border-[#d4d4d4] bg-white"
                }`}
              >
                <input
                  ref={fileInputRef}
                  id="prod-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileInputChange}
                  className="sr-only"
                />
                <div className="mb-1.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#f5f5f5] text-[#111111]">
                  {isUploadingImage ? (
                    <Upload className="h-4 w-4 animate-pulse" aria-hidden="true" />
                  ) : (
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  )}
                </div>
                <p className="text-xs font-semibold text-[#111111]">
                  {isUploadingImage
                    ? "Uploading product image..."
                    : "Drag & drop an image here, or browse"}
                </p>
                <p className="mt-0.5 text-[11px] text-[#666666]">
                  JPEG, PNG, or WebP (at least 96 × 96 pixels)
                </p>
                <button
                  type="button"
                  disabled={isUploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#111111] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#7c184a] disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isUploadingImage ? "Uploading..." : "Upload Image"}
                  </span>
                </button>
              </div>
            </div>

            {uploadError ? (
              <p role="alert" className="text-xs font-semibold text-[#a12535]">
                {uploadError}
              </p>
            ) : null}

            {/* Quick-Pick Gallery */}
            <div>
              <p className="mb-2 text-xs font-semibold text-[#666666]">
                Or quick-pick an existing Fynnestlady image:
              </p>
              <div className="grid grid-cols-4 gap-2">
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
                      className={`relative aspect-square overflow-hidden rounded-[8px] border-2 transition-all ${
                        selected
                          ? "border-[#7c184a] ring-2 ring-[#7c184a]/25"
                          : "border-[#dddddd] hover:border-[#111111]"
                      }`}
                    >
                      <Image
                        src={protectedPhotoSrc(img.src)}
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
            </div>

            <div className="ui-field">
              <label htmlFor="prod-image-path" className="ui-field__label">
                Protected image path
              </label>
              <input
                id="prod-image-path"
                type="text"
                value={formState.image}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, image: e.target.value }))
                }
                placeholder="/images/products/product-1.jpeg"
                className="min-h-[44px] w-full rounded-[10px] border border-[#dddddd] bg-white px-3.5 text-sm text-[#111111]"
              />
            </div>
          </section>
          </div>

          <section aria-labelledby="listing-content-title" className="min-w-0 space-y-5 rounded-2xl border border-[#e8e1e5] bg-white p-4 sm:p-6">
          <div>
            <h3 id="listing-content-title" className="text-lg font-semibold text-[#111111]">Product information</h3>
            <p className="mt-1 text-sm text-[#695b65]">Show customers the verified description, ingredients, benefits and usage guidance.</p>
          </div>
          {/* Description */}
          <div className="ui-field">
            <label htmlFor="prod-description" className="ui-field__label">
              Description
            </label>
            <textarea
              id="prod-description"
              rows={6}
              value={formState.description}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Describe the formula, feel, and skincare goals..."
              className="w-full rounded-[10px] border border-[#dddddd] bg-white p-3 text-sm text-[#111111]"
            />
          </div>

          {/* Concerns */}
          <fieldset className="space-y-2">
            <legend className="ui-field__label">Skin Concerns</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {CONCERN_ENTRIES.map(([value, label]) => {
                const checked = formState.concerns.includes(value);
                return (
                  <label
                    key={value}
                    className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-[10px] border px-3 py-2 text-sm transition-colors ${
                      checked
                        ? "border-[#7c184a] bg-[#fdf6f9] font-semibold text-[#7c184a]"
                        : "border-[#eeeeee] bg-white text-[#111111]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleConcern(value)}
                      className="h-4 w-4 accent-[#7c184a]"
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
                rows={6}
                value={formState.benefitsText}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    benefitsText: e.target.value,
                  }))
                }
                placeholder={"Supports smoother-looking skin.\nTargets dark spots."}
                className="w-full rounded-[10px] border border-[#dddddd] bg-white p-3 text-sm text-[#111111]"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="prod-how-to-use" className="ui-field__label">
                How to Use (one step per line)
              </label>
              <textarea
                id="prod-how-to-use"
                rows={6}
                value={formState.howToUseText}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    howToUseText: e.target.value,
                  }))
                }
                placeholder={"Apply to damp skin.\nRinse with lukewarm water."}
                className="w-full rounded-[10px] border border-[#dddddd] bg-white p-3 text-sm text-[#111111]"
              />
            </div>
          </div>

          <div className="ui-field">
            <label htmlFor="prod-ingredients" className="ui-field__label">
              Key Ingredients (comma-separated)
            </label>
            <textarea
              id="prod-ingredients"
              rows={3}
              value={formState.keyIngredientsText}
              onChange={(e) =>
                setFormState((prev) => ({
                  ...prev,
                  keyIngredientsText: e.target.value,
                }))
              }
              placeholder="Kojic acid, Licorice, Honey, Vitamin E"
              className="min-h-[88px] w-full rounded-[10px] border border-[#dddddd] bg-white p-3 text-sm text-[#111111]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="ui-field">
              <label htmlFor="prod-warnings" className="ui-field__label">
                Warnings
              </label>
              <textarea
                id="prod-warnings"
                rows={5}
                value={formState.warnings}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    warnings: e.target.value,
                  }))
                }
                className="w-full rounded-[10px] border border-[#dddddd] bg-white p-3 text-sm text-[#111111]"
              />
            </div>

            <div className="ui-field">
              <label htmlFor="prod-delivery" className="ui-field__label">
                Delivery Note
              </label>
              <textarea
                id="prod-delivery"
                rows={5}
                value={formState.delivery}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    delivery: e.target.value,
                  }))
                }
                className="w-full rounded-[10px] border border-[#dddddd] bg-white p-3 text-sm text-[#111111]"
              />
            </div>
          </div>

          </section>

          <div className="sticky bottom-0 z-10 grid grid-cols-2 items-center gap-2 rounded-xl border border-[#e8e1e5] bg-white p-3 shadow-md sm:flex sm:flex-wrap sm:justify-end sm:gap-3 sm:p-4">
            <p className="col-span-2 text-xs text-[#695b65] sm:mr-auto">Listing changes apply when you save.</p>
            <button
              type="button"
              onClick={closeEditor}
              disabled={isSaving || isUploadingImage}
              className="inline-flex min-h-[44px] min-w-0 items-center justify-center rounded-full border border-[#dddddd] bg-white px-3 text-sm font-semibold text-[#111111] hover:border-[#111111] disabled:opacity-50 sm:px-5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploadingImage}
              aria-busy={isSaving}
              className="inline-flex min-h-[44px] min-w-0 items-center justify-center rounded-full bg-[#7c184a] px-3 text-sm font-semibold text-white transition-colors hover:bg-[#5e1238] disabled:opacity-50 sm:px-6"
            >
              {isSaving
                ? "Saving..."
                : editingProduct
                  ? "Save Changes"
                  : "Create Listing"}
            </button>
          </div>
        </form>
      </section>
      )}

      {/* Delete Confirmation Modal (Native <dialog>) */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-product-title"
        className="ui-dialog mx-auto my-auto max-w-md rounded-[14px] border border-[#eeeeee] bg-white"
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
          className="text-xl font-semibold text-[#111111]"
        >
          Delete Product Listing?
        </h2>
        <p className="mt-2 text-sm text-[#666666]">
          Are you sure you want to permanently remove{" "}
          <strong className="text-[#111111]">{deletingProduct?.name}</strong>{" "}
          from the Fynnestlady catalogue? This removes the listing from the shop.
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
            <span>{isDeleting ? "Deleting..." : "Delete Listing"}</span>
          </button>
        </div>
      </dialog>
    </div>
  );
}
