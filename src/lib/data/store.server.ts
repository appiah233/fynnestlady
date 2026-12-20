import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  CONCERN_LABELS,
  VERIFIED_PRODUCTS,
  type Product,
  type ProductConcern,
  type ProductVariant,
  type SkinType,
} from "@/lib/data/products";
import {
  isMessageStatus,
  validateMessageInput,
  type CreateMessageInput,
  type CustomerMessage,
  type MessageStatus,
} from "@/lib/data/messages";
import {
  normalizeDiscountCode,
  validateDiscountInput,
  type CreateDiscountInput,
  type DiscountRule,
} from "@/lib/data/discounts";

export class StoreValidationError extends Error {
  readonly fieldErrors: Record<string, string>;

  constructor(message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = "StoreValidationError";
    this.fieldErrors = fieldErrors;
  }
}

export interface CreateProductInput {
  id?: string;
  slug?: string;
  name: string;
  subtitle?: string;
  category: string;
  concerns?: ProductConcern[];
  skinTypes?: SkinType[];
  price: number; // minor units (pesewas)
  compareAtPrice?: number;
  image?: string;
  badge?: "new" | "bestseller" | "limited" | null;
  stockStatus?: "in-stock" | "low" | "out-of-stock";
  description?: string;
  benefits?: string[];
  keyIngredients?: string[];
  howToUse?: string[];
  warnings?: string | string[];
  delivery?: string;
  variants?: ProductVariant[];
  fixture?: boolean;
}

export type UpdateProductPatch = Partial<CreateProductInput>;

export interface UpdateMessagePatch {
  status?: MessageStatus;
  adminNotes?: string;
}

export type UpdateDiscountPatch = Partial<CreateDiscountInput>;

interface StoreSnapshot {
  version: 1;
  products: Product[];
  messages: CustomerMessage[];
  discounts: DiscountRule[];
}

const VALID_STOCK_STATUSES = new Set(["in-stock", "low", "out-of-stock"]);
const VALID_BADGES = new Set(["new", "bestseller", "limited"]);
const VALID_CONCERNS = new Set<string>(Object.keys(CONCERN_LABELS));
const VALID_SKIN_TYPES = new Set<string>([
  "dry",
  "oily",
  "combination",
  "sensitive",
  "all",
]);
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const DEFAULT_IMAGE = "/images/products/product-1.jpeg";
const DEFAULT_DELIVERY =
  "Available for nationwide delivery across Ghana and international shipping worldwide.";
const DEFAULT_WARNINGS = "For external use only.";

const globalForStore = globalThis as unknown as {
  __fynnestladyStoreCache?: Map<string, StoreSnapshot>;
  __fynnestladyStoreLocks?: Map<string, Promise<unknown>>;
};

function getCacheMap(): Map<string, StoreSnapshot> {
  if (!globalForStore.__fynnestladyStoreCache) {
    globalForStore.__fynnestladyStoreCache = new Map();
  }
  return globalForStore.__fynnestladyStoreCache;
}

function getLockMap(): Map<string, Promise<unknown>> {
  if (!globalForStore.__fynnestladyStoreLocks) {
    globalForStore.__fynnestladyStoreLocks = new Map();
  }
  return globalForStore.__fynnestladyStoreLocks;
}

function resolveStorePath(): string {
  const override = process.env.FYNNESTLADY_STORE_PATH?.trim();
  if (override) {
    return path.resolve(override);
  }
  return path.join(process.cwd(), ".fynnestlady-data", "store.json");
}

function cloneSnapshot(snapshot: StoreSnapshot): StoreSnapshot {
  return structuredClone(snapshot);
}

function createSeedMessages(): CustomerMessage[] {
  const now = Date.now();
  const twoHoursAgo = new Date(now - 2 * 60 * 60 * 1000).toISOString();
  const oneDayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();

  return [
    {
      id: "msg-seed-eden-bliss-01",
      customerName: "Ama Mensah",
      customerEmail: "ama.mensah@example.com",
      customerPhone: "+233 24 555 0142",
      topic: "product-inquiry",
      subject: "Eden Bliss Deluxe Soap for uneven body tone",
      message:
        "Hello Fynnestlady team, I would like to know how often I should use Eden Bliss Deluxe Soap each week if I have sensitive skin, and whether you deliver to Kumasi.",
      productSlug: "eden-bliss-deluxe-soap",
      status: "unread",
      createdAt: twoHoursAgo,
      updatedAt: twoHoursAgo,
    },
    {
      id: "msg-seed-blosom-milk-02",
      customerName: "Efua Boateng",
      customerEmail: "efua.boateng@example.com",
      customerPhone: "+233 50 555 0198",
      topic: "skincare-routine",
      subject: "Pairing Blosom Face Lightening Milk in an evening routine",
      message:
        "Hi there! I recently ordered the 100 ml Blosom Face Lightening Milk. Should I apply Revive Essence Toner right before it at night, and do I need a separate moisturiser afterwards?",
      productSlug: "blosom-face-lightening-milk",
      status: "read",
      adminNotes:
        "Recommended cleansing, applying Revive Essence Toner, then Blosom Face Lightening Milk and daily morning SPF.",
      createdAt: oneDayAgo,
      updatedAt: oneDayAgo,
    },
  ];
}

function createSeedDiscounts(): DiscountRule[] {
  const now = new Date().toISOString();
  return [
    {
      id: "disc-fynnest10",
      code: "FYNNEST10",
      title: "Welcome 10% Off",
      description:
        "10% off your skincare order (Ghana & international delivery).",
      type: "percentage",
      value: 10,
      scope: "all",
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function createSeedSnapshot(): StoreSnapshot {
  return {
    version: 1,
    products: structuredClone(VERIFIED_PRODUCTS),
    messages: createSeedMessages(),
    discounts: createSeedDiscounts(),
  };
}

async function persistSnapshot(
  storePath: string,
  snapshot: StoreSnapshot
): Promise<void> {
  try {
    await mkdir(path.dirname(storePath), { recursive: true });
    await writeFile(storePath, JSON.stringify(snapshot, null, 2), "utf8");
  } catch {
    // Fall back to in-memory cache cleanly on read-only filesystems (e.g. serverless).
  }
}

async function loadSnapshot(storePath: string): Promise<StoreSnapshot> {
  const cache = getCacheMap();
  const cached = cache.get(storePath);
  if (cached) {
    return cached;
  }

  try {
    const raw = await readFile(storePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreSnapshot>;
    if (Array.isArray(parsed.products) && Array.isArray(parsed.messages)) {
      const loaded: StoreSnapshot = {
        version: 1,
        products: parsed.products,
        messages: parsed.messages,
        discounts: Array.isArray(parsed.discounts)
          ? parsed.discounts
          : createSeedDiscounts(),
      };
      cache.set(storePath, loaded);
      return loaded;
    }
  } catch {
    // File does not exist yet or is unreadable — seed below.
  }

  const seeded = createSeedSnapshot();
  cache.set(storePath, seeded);
  await persistSnapshot(storePath, seeded);
  return seeded;
}

async function withStoreWrite<T>(
  mutator: (snapshot: StoreSnapshot) => T | Promise<T>
): Promise<T> {
  const storePath = resolveStorePath();
  const locks = getLockMap();
  const previous = locks.get(storePath) ?? Promise.resolve();

  let result!: T;
  const next = previous
    .catch(() => undefined)
    .then(async () => {
      const snapshot = await loadSnapshot(storePath);
      const working = cloneSnapshot(snapshot);
      result = await mutator(working);
      getCacheMap().set(storePath, working);
      await persistSnapshot(storePath, working);
    });

  locks.set(storePath, next);
  try {
    await next;
    return result;
  } finally {
    if (locks.get(storePath) === next) {
      locks.delete(storePath);
    }
  }
}

function slugify(value: string): string {
  const parts = value
    .toLowerCase()
    .trim()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return parts.join("-") || "product";
}

function isSafeImagePath(image: string): boolean {
  if (image.startsWith("/") && !image.startsWith("//")) {
    return image.length > 1 && !image.includes("..");
  }
  if (image.startsWith("https://")) {
    try {
      const parsed = new URL(image);
      return parsed.protocol === "https:" && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }
  return false;
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function normalizeConcerns(value: unknown): ProductConcern[] {
  if (!Array.isArray(value)) return ["everyday"];
  const valid = value.filter(
    (item): item is ProductConcern =>
      typeof item === "string" && VALID_CONCERNS.has(item)
  );
  return valid.length > 0 ? Array.from(new Set(valid)) : ["everyday"];
}

function normalizeSkinTypes(value: unknown): SkinType[] {
  if (!Array.isArray(value)) return ["all"];
  const valid = value.filter(
    (item): item is SkinType =>
      typeof item === "string" && VALID_SKIN_TYPES.has(item)
  );
  return valid.length > 0 ? Array.from(new Set(valid)) : ["all"];
}

function defaultStockForStatus(
  stockStatus: "in-stock" | "low" | "out-of-stock"
): number {
  if (stockStatus === "out-of-stock") return 0;
  if (stockStatus === "low") return 5;
  return 20;
}

function buildDefaultVariant(params: {
  slug: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  stockStatus: "in-stock" | "low" | "out-of-stock";
}): ProductVariant {
  const code =
    params.slug.replace(/-/g, "").slice(0, 6).toUpperCase() || "ITEM";
  return {
    id: `var-${params.slug}-standard`,
    sku: `FL-${code}-${randomUUID().slice(0, 4).toUpperCase()}`,
    name: `${params.name} — Standard`,
    size: "Standard",
    price: params.price,
    ...(params.compareAtPrice !== undefined
      ? { compareAtPrice: params.compareAtPrice }
      : {}),
    stock: defaultStockForStatus(params.stockStatus),
  };
}

function validateVariants(
  variants: unknown,
  fieldErrors: Record<string, string>
): ProductVariant[] | undefined {
  if (variants === undefined) return undefined;
  if (!Array.isArray(variants)) {
    fieldErrors.variants = "Variants must be an array.";
    return undefined;
  }

  const normalized: ProductVariant[] = [];
  for (let i = 0; i < variants.length; i += 1) {
    const raw = variants[i];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      fieldErrors.variants = `Variant #${i + 1} must be an object.`;
      return undefined;
    }
    const v = raw as Record<string, unknown>;
    const name = typeof v.name === "string" ? v.name.trim() : "";
    const sku = typeof v.sku === "string" ? v.sku.trim() : "";
    const size = typeof v.size === "string" ? v.size.trim() : "Standard";
    const price = v.price;
    const compareAtPrice = v.compareAtPrice;
    const stock = v.stock ?? 0;

    if (!name || !sku) {
      fieldErrors.variants = `Variant #${i + 1} requires a name and SKU.`;
      return undefined;
    }
    if (typeof price !== "number" || !Number.isInteger(price) || price < 0) {
      fieldErrors.variants = `Variant #${i + 1} price must be a non-negative integer in pesewas.`;
      return undefined;
    }
    if (
      compareAtPrice !== undefined &&
      compareAtPrice !== null &&
      (typeof compareAtPrice !== "number" ||
        !Number.isInteger(compareAtPrice) ||
        compareAtPrice < 0)
    ) {
      fieldErrors.variants = `Variant #${i + 1} compareAtPrice must be a non-negative integer in pesewas.`;
      return undefined;
    }
    if (typeof stock !== "number" || !Number.isInteger(stock) || stock < 0) {
      fieldErrors.variants = `Variant #${i + 1} stock must be a non-negative integer.`;
      return undefined;
    }

    normalized.push({
      id:
        typeof v.id === "string" && v.id.trim()
          ? v.id.trim()
          : `var-${randomUUID().slice(0, 8)}`,
      sku,
      name,
      size: size || "Standard",
      price,
      ...(typeof compareAtPrice === "number" ? { compareAtPrice } : {}),
      stock,
    });
  }

  return normalized;
}

function makeUniqueSlug(baseSlug: string, existingSlugs: Set<string>): string {
  if (!existingSlugs.has(baseSlug)) return baseSlug;
  let counter = 2;
  while (existingSlugs.has(`${baseSlug}-${counter}`)) {
    counter += 1;
  }
  return `${baseSlug}-${counter}`;
}

// ============================================================================
// MANAGED PRODUCTS API
// ============================================================================

export async function listManagedProducts(): Promise<Product[]> {
  const snapshot = await loadSnapshot(resolveStorePath());
  return structuredClone(snapshot.products);
}

export async function getManagedProductById(
  id: string
): Promise<Product | undefined> {
  const snapshot = await loadSnapshot(resolveStorePath());
  const match = snapshot.products.find((p) => p.id === id);
  return match ? structuredClone(match) : undefined;
}

export async function getManagedProductBySlug(
  slug: string
): Promise<Product | undefined> {
  const snapshot = await loadSnapshot(resolveStorePath());
  const match = snapshot.products.find((p) => p.slug === slug);
  return match ? structuredClone(match) : undefined;
}

export async function createManagedProduct(
  input: unknown
): Promise<Product> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new StoreValidationError("Product payload must be a JSON object.", {
      _form: "Product payload must be a JSON object.",
    });
  }

  const raw = input as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (name.length < 2) {
    fieldErrors.name = "Product name must be at least 2 characters.";
  } else if (name.length > 140) {
    fieldErrors.name = "Product name must be 140 characters or fewer.";
  }

  const category = typeof raw.category === "string" ? raw.category.trim() : "";
  if (category.length < 2) {
    fieldErrors.category = "Category is required.";
  } else if (category.length > 80) {
    fieldErrors.category = "Category must be 80 characters or fewer.";
  }

  const price = raw.price;
  if (typeof price !== "number" || !Number.isInteger(price) || price < 0) {
    fieldErrors.price = "Price must be a non-negative integer in pesewas.";
  }

  let compareAtPrice: number | undefined;
  if (raw.compareAtPrice !== undefined && raw.compareAtPrice !== null && raw.compareAtPrice !== "") {
    if (
      typeof raw.compareAtPrice !== "number" ||
      !Number.isInteger(raw.compareAtPrice) ||
      raw.compareAtPrice < 0
    ) {
      fieldErrors.compareAtPrice =
        "Compare-at price must be a non-negative integer in pesewas.";
    } else {
      compareAtPrice = raw.compareAtPrice;
    }
  }

  const rawStockStatus =
    raw.stockStatus === undefined || raw.stockStatus === ""
      ? "in-stock"
      : raw.stockStatus;
  if (
    typeof rawStockStatus !== "string" ||
    !VALID_STOCK_STATUSES.has(rawStockStatus)
  ) {
    fieldErrors.stockStatus =
      "Stock status must be 'in-stock', 'low', or 'out-of-stock'.";
  }

  const rawImage =
    raw.image === undefined || raw.image === ""
      ? DEFAULT_IMAGE
      : typeof raw.image === "string"
        ? raw.image.trim()
        : "";
  if (!rawImage || !isSafeImagePath(rawImage)) {
    fieldErrors.image =
      "Image path must start with '/' (local asset) or 'https://'.";
  }

  let badge: Product["badge"];
  if (raw.badge !== undefined && raw.badge !== null && raw.badge !== "") {
    if (typeof raw.badge !== "string" || !VALID_BADGES.has(raw.badge)) {
      fieldErrors.badge = "Badge must be 'new', 'bestseller', or 'limited'.";
    } else {
      badge = raw.badge as Product["badge"];
    }
  }

  const explicitSlug =
    typeof raw.slug === "string" && raw.slug.trim().length > 0
      ? raw.slug.trim().toLowerCase()
      : undefined;
  if (explicitSlug && !SLUG_PATTERN.test(explicitSlug)) {
    fieldErrors.slug =
      "Slug must contain lowercase letters, numbers, and hyphens only.";
  }

  const parsedVariants = validateVariants(raw.variants, fieldErrors);

  const errorKeys = Object.keys(fieldErrors);
  if (errorKeys.length > 0) {
    throw new StoreValidationError(fieldErrors[errorKeys[0]], fieldErrors);
  }

  const stockStatus = rawStockStatus as Product["stockStatus"];
  const validatedPrice = price as number;

  return withStoreWrite((snapshot) => {
    const existingSlugs = new Set(snapshot.products.map((p) => p.slug));
    if (explicitSlug && existingSlugs.has(explicitSlug)) {
      throw new StoreValidationError("A product with this slug already exists.", {
        slug: "A product with this slug already exists.",
      });
    }

    const slug = explicitSlug ?? makeUniqueSlug(slugify(name), existingSlugs);
    const id =
      typeof raw.id === "string" && raw.id.trim().length > 0
        ? raw.id.trim()
        : `prod-${slug}-${randomUUID().slice(0, 8)}`;

    if (snapshot.products.some((p) => p.id === id)) {
      throw new StoreValidationError("A product with this id already exists.", {
        id: "A product with this id already exists.",
      });
    }

    const variants =
      parsedVariants && parsedVariants.length > 0
        ? parsedVariants
        : [
            buildDefaultVariant({
              slug,
              name,
              price: validatedPrice,
              compareAtPrice,
              stockStatus,
            }),
          ];

    const subtitle =
      typeof raw.subtitle === "string" && raw.subtitle.trim()
        ? raw.subtitle.trim()
        : undefined;

    const warnings = Array.isArray(raw.warnings)
      ? normalizeStringArray(raw.warnings)
      : typeof raw.warnings === "string" && raw.warnings.trim()
        ? raw.warnings.trim()
        : DEFAULT_WARNINGS;

    const created: Product = {
      id,
      slug,
      name,
      ...(subtitle ? { subtitle } : {}),
      category,
      concerns: normalizeConcerns(raw.concerns),
      skinTypes: normalizeSkinTypes(raw.skinTypes),
      price: validatedPrice,
      ...(compareAtPrice !== undefined ? { compareAtPrice } : {}),
      image: rawImage,
      ...(badge ? { badge } : {}),
      stockStatus,
      description:
        typeof raw.description === "string" ? raw.description.trim() : "",
      benefits: normalizeStringArray(raw.benefits),
      keyIngredients: normalizeStringArray(raw.keyIngredients),
      howToUse: normalizeStringArray(raw.howToUse),
      warnings,
      delivery:
        typeof raw.delivery === "string" && raw.delivery.trim()
          ? raw.delivery.trim()
          : DEFAULT_DELIVERY,
      variants,
      fixture: typeof raw.fixture === "boolean" ? raw.fixture : false,
    };

    snapshot.products.push(created);
    return structuredClone(created);
  });
}

export async function updateManagedProduct(
  id: string,
  patch: unknown
): Promise<Product | null> {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    throw new StoreValidationError("Update payload must be a JSON object.", {
      _form: "Update payload must be a JSON object.",
    });
  }

  const raw = patch as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};

  if (raw.name !== undefined) {
    if (typeof raw.name !== "string" || raw.name.trim().length < 2) {
      fieldErrors.name = "Product name must be at least 2 characters.";
    } else if (raw.name.trim().length > 140) {
      fieldErrors.name = "Product name must be 140 characters or fewer.";
    }
  }

  if (raw.category !== undefined) {
    if (typeof raw.category !== "string" || raw.category.trim().length < 2) {
      fieldErrors.category = "Category must be at least 2 characters.";
    } else if (raw.category.trim().length > 80) {
      fieldErrors.category = "Category must be 80 characters or fewer.";
    }
  }

  if (raw.price !== undefined) {
    if (
      typeof raw.price !== "number" ||
      !Number.isInteger(raw.price) ||
      raw.price < 0
    ) {
      fieldErrors.price = "Price must be a non-negative integer in pesewas.";
    }
  }

  if (
    raw.compareAtPrice !== undefined &&
    raw.compareAtPrice !== null &&
    raw.compareAtPrice !== ""
  ) {
    if (
      typeof raw.compareAtPrice !== "number" ||
      !Number.isInteger(raw.compareAtPrice) ||
      raw.compareAtPrice < 0
    ) {
      fieldErrors.compareAtPrice =
        "Compare-at price must be a non-negative integer in pesewas.";
    }
  }

  if (raw.stockStatus !== undefined) {
    if (
      typeof raw.stockStatus !== "string" ||
      !VALID_STOCK_STATUSES.has(raw.stockStatus)
    ) {
      fieldErrors.stockStatus =
        "Stock status must be 'in-stock', 'low', or 'out-of-stock'.";
    }
  }

  if (raw.image !== undefined) {
    if (typeof raw.image !== "string" || !isSafeImagePath(raw.image.trim())) {
      fieldErrors.image =
        "Image path must start with '/' (local asset) or 'https://'.";
    }
  }

  if (raw.badge !== undefined && raw.badge !== null && raw.badge !== "") {
    if (typeof raw.badge !== "string" || !VALID_BADGES.has(raw.badge)) {
      fieldErrors.badge = "Badge must be 'new', 'bestseller', or 'limited'.";
    }
  }

  if (raw.slug !== undefined) {
    if (
      typeof raw.slug !== "string" ||
      !SLUG_PATTERN.test(raw.slug.trim().toLowerCase())
    ) {
      fieldErrors.slug =
        "Slug must contain lowercase letters, numbers, and hyphens only.";
    }
  }

  const parsedVariants = validateVariants(raw.variants, fieldErrors);

  const errorKeys = Object.keys(fieldErrors);
  if (errorKeys.length > 0) {
    throw new StoreValidationError(fieldErrors[errorKeys[0]], fieldErrors);
  }

  return withStoreWrite((snapshot) => {
    const index = snapshot.products.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const current = snapshot.products[index];
    const nextSlug =
      typeof raw.slug === "string"
        ? raw.slug.trim().toLowerCase()
        : current.slug;

    if (
      nextSlug !== current.slug &&
      snapshot.products.some((p) => p.id !== id && p.slug === nextSlug)
    ) {
      throw new StoreValidationError("A product with this slug already exists.", {
        slug: "A product with this slug already exists.",
      });
    }

    const updated: Product = {
      ...current,
      slug: nextSlug,
      ...(typeof raw.name === "string" ? { name: raw.name.trim() } : {}),
      ...(raw.subtitle !== undefined
        ? {
            subtitle:
              typeof raw.subtitle === "string" && raw.subtitle.trim()
                ? raw.subtitle.trim()
                : undefined,
          }
        : {}),
      ...(typeof raw.category === "string"
        ? { category: raw.category.trim() }
        : {}),
      ...(raw.concerns !== undefined
        ? { concerns: normalizeConcerns(raw.concerns) }
        : {}),
      ...(raw.skinTypes !== undefined
        ? { skinTypes: normalizeSkinTypes(raw.skinTypes) }
        : {}),
      ...(typeof raw.price === "number" ? { price: raw.price } : {}),
      ...(raw.compareAtPrice !== undefined
        ? {
            compareAtPrice:
              typeof raw.compareAtPrice === "number"
                ? raw.compareAtPrice
                : undefined,
          }
        : {}),
      ...(typeof raw.image === "string" ? { image: raw.image.trim() } : {}),
      ...(raw.badge !== undefined
        ? {
            badge:
              typeof raw.badge === "string" && VALID_BADGES.has(raw.badge)
                ? (raw.badge as Product["badge"])
                : undefined,
          }
        : {}),
      ...(typeof raw.stockStatus === "string"
        ? { stockStatus: raw.stockStatus as Product["stockStatus"] }
        : {}),
      ...(typeof raw.description === "string"
        ? { description: raw.description.trim() }
        : {}),
      ...(raw.benefits !== undefined
        ? { benefits: normalizeStringArray(raw.benefits) }
        : {}),
      ...(raw.keyIngredients !== undefined
        ? { keyIngredients: normalizeStringArray(raw.keyIngredients) }
        : {}),
      ...(raw.howToUse !== undefined
        ? { howToUse: normalizeStringArray(raw.howToUse) }
        : {}),
      ...(raw.warnings !== undefined
        ? {
            warnings: Array.isArray(raw.warnings)
              ? normalizeStringArray(raw.warnings)
              : typeof raw.warnings === "string"
                ? raw.warnings.trim()
                : current.warnings,
          }
        : {}),
      ...(typeof raw.delivery === "string"
        ? { delivery: raw.delivery.trim() || DEFAULT_DELIVERY }
        : {}),
      ...(typeof raw.fixture === "boolean" ? { fixture: raw.fixture } : {}),
    };

    if (parsedVariants && parsedVariants.length > 0) {
      updated.variants = parsedVariants;
      if (raw.price === undefined) {
        updated.price = parsedVariants[0].price;
      }
    } else if (updated.variants.length > 0 && raw.price !== undefined) {
      updated.variants = updated.variants.map((variant, idx) =>
        idx === 0
          ? {
              ...variant,
              price: updated.price,
              ...(raw.compareAtPrice !== undefined
                ? { compareAtPrice: updated.compareAtPrice }
                : {}),
            }
          : variant
      );
    }

    snapshot.products[index] = updated;
    return structuredClone(updated);
  });
}

export async function deleteManagedProduct(id: string): Promise<boolean> {
  return withStoreWrite((snapshot) => {
    const index = snapshot.products.findIndex((p) => p.id === id);
    if (index === -1) return false;
    snapshot.products.splice(index, 1);
    return true;
  });
}

// ============================================================================
// CUSTOMER MESSAGES API
// ============================================================================

export async function listCustomerMessages(
  statusFilter?: MessageStatus
): Promise<CustomerMessage[]> {
  const snapshot = await loadSnapshot(resolveStorePath());
  const filtered = statusFilter
    ? snapshot.messages.filter((m) => m.status === statusFilter)
    : snapshot.messages;

  return structuredClone(filtered).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export async function getCustomerMessageById(
  id: string
): Promise<CustomerMessage | undefined> {
  const snapshot = await loadSnapshot(resolveStorePath());
  const match = snapshot.messages.find((m) => m.id === id);
  return match ? structuredClone(match) : undefined;
}

export async function createCustomerMessage(
  input: CreateMessageInput
): Promise<CustomerMessage> {
  const validation = validateMessageInput(input);
  if (!validation.ok) {
    throw new StoreValidationError(validation.error, validation.fieldErrors);
  }

  return withStoreWrite((snapshot) => {
    const now = new Date().toISOString();
    const created: CustomerMessage = {
      id: `msg-${randomUUID()}`,
      ...validation.data,
      status: "unread",
      createdAt: now,
      updatedAt: now,
    };

    snapshot.messages.unshift(created);
    return structuredClone(created);
  });
}

export async function updateCustomerMessage(
  id: string,
  patch: unknown
): Promise<CustomerMessage | null> {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    throw new StoreValidationError("Update payload must be a JSON object.", {
      _form: "Update payload must be a JSON object.",
    });
  }

  const raw = patch as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};

  if (raw.status !== undefined && !isMessageStatus(raw.status)) {
    fieldErrors.status =
      "Status must be 'unread', 'read', 'replied', or 'archived'.";
  }

  if (raw.adminNotes !== undefined && raw.adminNotes !== null) {
    if (typeof raw.adminNotes !== "string") {
      fieldErrors.adminNotes = "Admin notes must be a string.";
    } else if (raw.adminNotes.trim().length > 2000) {
      fieldErrors.adminNotes = "Admin notes must be 2000 characters or fewer.";
    }
  }

  const errorKeys = Object.keys(fieldErrors);
  if (errorKeys.length > 0) {
    throw new StoreValidationError(fieldErrors[errorKeys[0]], fieldErrors);
  }

  return withStoreWrite((snapshot) => {
    const index = snapshot.messages.findIndex((m) => m.id === id);
    if (index === -1) return null;

    const current = snapshot.messages[index];
    const nextAdminNotes =
      raw.adminNotes === undefined
        ? current.adminNotes
        : typeof raw.adminNotes === "string" && raw.adminNotes.trim()
          ? raw.adminNotes.trim()
          : undefined;

    const updated: CustomerMessage = {
      ...current,
      ...(raw.status !== undefined ? { status: raw.status as MessageStatus } : {}),
      ...(nextAdminNotes !== undefined
        ? { adminNotes: nextAdminNotes }
        : { adminNotes: undefined }),
      updatedAt: new Date().toISOString(),
    };

    if (updated.adminNotes === undefined) {
      delete updated.adminNotes;
    }

    snapshot.messages[index] = updated;
    return structuredClone(updated);
  });
}

export async function deleteCustomerMessage(id: string): Promise<boolean> {
  return withStoreWrite((snapshot) => {
    const index = snapshot.messages.findIndex((m) => m.id === id);
    if (index === -1) return false;
    snapshot.messages.splice(index, 1);
    return true;
  });
}

// ============================================================================
// DISCOUNTS & PROMO CODES API
// ============================================================================

export async function listDiscounts(): Promise<DiscountRule[]> {
  const snapshot = await loadSnapshot(resolveStorePath());
  return structuredClone(snapshot.discounts).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export async function getDiscountById(
  id: string
): Promise<DiscountRule | undefined> {
  const snapshot = await loadSnapshot(resolveStorePath());
  const match = snapshot.discounts.find((d) => d.id === id);
  return match ? structuredClone(match) : undefined;
}

export async function getDiscountByCode(
  code: string
): Promise<DiscountRule | undefined> {
  const normalized = normalizeDiscountCode(code);
  if (!normalized) return undefined;
  const snapshot = await loadSnapshot(resolveStorePath());
  const match = snapshot.discounts.find(
    (d) => normalizeDiscountCode(d.code) === normalized
  );
  return match ? structuredClone(match) : undefined;
}

export async function createDiscount(input: unknown): Promise<DiscountRule> {
  const validation = validateDiscountInput(input);
  if (!validation.ok) {
    throw new StoreValidationError(validation.error, validation.fieldErrors);
  }

  return withStoreWrite((snapshot) => {
    const duplicate = snapshot.discounts.some(
      (d) => normalizeDiscountCode(d.code) === validation.data.code
    );
    if (duplicate) {
      throw new StoreValidationError("A promo code with this code already exists.", {
        code: "A promo code with this code already exists.",
      });
    }

    const now = new Date().toISOString();
    const created: DiscountRule = {
      id: `disc-${randomUUID().slice(0, 8)}`,
      ...validation.data,
      createdAt: now,
      updatedAt: now,
    };

    snapshot.discounts.unshift(created);
    return structuredClone(created);
  });
}

export async function updateDiscount(
  id: string,
  patch: unknown
): Promise<DiscountRule | null> {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    throw new StoreValidationError("Update payload must be a JSON object.", {
      _form: "Update payload must be a JSON object.",
    });
  }

  const raw = patch as Record<string, unknown>;

  return withStoreWrite((snapshot) => {
    const index = snapshot.discounts.findIndex((d) => d.id === id);
    if (index === -1) return null;

    const current = snapshot.discounts[index];
    const merged: Record<string, unknown> = {
      code: raw.code !== undefined ? raw.code : current.code,
      title: raw.title !== undefined ? raw.title : current.title,
      description:
        raw.description !== undefined ? raw.description : current.description,
      type: raw.type !== undefined ? raw.type : current.type,
      value: raw.value !== undefined ? raw.value : current.value,
      scope: raw.scope !== undefined ? raw.scope : current.scope,
      targetCategory:
        raw.targetCategory !== undefined
          ? raw.targetCategory
          : current.targetCategory,
      targetProductId:
        raw.targetProductId !== undefined
          ? raw.targetProductId
          : current.targetProductId,
      minSubtotalMinor:
        raw.minSubtotalMinor !== undefined
          ? raw.minSubtotalMinor
          : current.minSubtotalMinor,
      active: raw.active !== undefined ? raw.active : current.active,
      expiresAt:
        raw.expiresAt !== undefined ? raw.expiresAt : current.expiresAt,
    };

    const validation = validateDiscountInput(merged);
    if (!validation.ok) {
      throw new StoreValidationError(validation.error, validation.fieldErrors);
    }

    const duplicate = snapshot.discounts.some(
      (d) =>
        d.id !== id && normalizeDiscountCode(d.code) === validation.data.code
    );
    if (duplicate) {
      throw new StoreValidationError("A promo code with this code already exists.", {
        code: "A promo code with this code already exists.",
      });
    }

    const updated: DiscountRule = {
      id: current.id,
      ...validation.data,
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString(),
    };

    snapshot.discounts[index] = updated;
    return structuredClone(updated);
  });
}

export async function deleteDiscount(id: string): Promise<boolean> {
  return withStoreWrite((snapshot) => {
    const index = snapshot.discounts.findIndex((d) => d.id === id);
    if (index === -1) return false;
    snapshot.discounts.splice(index, 1);
    return true;
  });
}
