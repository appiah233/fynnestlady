/**
 * FYNNESTLADY SKINCARE — DISCOUNTS & PROMO CODES DOMAIN (CLIENT & SERVER SAFE)
 *
 * Pure TypeScript module with zero SDK imports so storefront checkout,
 * admin dashboard, and API routes share discount types, validation, and
 * deterministic minor-unit (pesewas) math.
 */

export const DISCOUNT_TYPES = ["percentage", "fixed"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const DISCOUNT_SCOPES = ["all", "category", "product"] as const;
export type DiscountScope = (typeof DISCOUNT_SCOPES)[number];

export interface DiscountRule {
  id: string;
  code: string;
  title: string;
  description?: string;
  type: DiscountType;
  value: number; // percentage (1..90) OR fixed minor units (pesewas)
  scope: DiscountScope;
  targetCategory?: string;
  targetProductId?: string;
  minSubtotalMinor?: number;
  active: boolean;
  expiresAt?: string; // ISO date or undefined
  createdAt: string;
  updatedAt: string;
}

export interface CreateDiscountInput {
  code: string;
  title: string;
  description?: string;
  type: DiscountType;
  value: number;
  scope: DiscountScope;
  targetCategory?: string;
  targetProductId?: string;
  minSubtotalMinor?: number;
  active: boolean;
  expiresAt?: string;
}

export type DiscountValidationResult =
  | { ok: true; data: CreateDiscountInput }
  | { ok: false; error: string; fieldErrors: Record<string, string> };

const CODE_PATTERN = /^[A-Z0-9_-]{3,24}$/;

export function isDiscountType(value: unknown): value is DiscountType {
  return (
    typeof value === "string" &&
    (DISCOUNT_TYPES as readonly string[]).includes(value)
  );
}

export function isDiscountScope(value: unknown): value is DiscountScope {
  return (
    typeof value === "string" &&
    (DISCOUNT_SCOPES as readonly string[]).includes(value)
  );
}

export function normalizeDiscountCode(code: string): string {
  return code.trim().toUpperCase();
}

export function isDiscountExpired(
  rule: Pick<DiscountRule, "expiresAt">,
  nowMs: number = Date.now()
): boolean {
  if (!rule.expiresAt) return false;
  const parsed = Date.parse(rule.expiresAt);
  if (Number.isNaN(parsed)) return false;
  return parsed <= nowMs;
}

export function validateDiscountInput(input: unknown): DiscountValidationResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      ok: false,
      error: "Discount payload must be a valid JSON object.",
      fieldErrors: { _form: "Discount payload must be a valid JSON object." },
    };
  }

  const raw = input as Record<string, unknown>;
  const fieldErrors: Record<string, string> = {};

  const code =
    typeof raw.code === "string" ? normalizeDiscountCode(raw.code) : "";
  if (!CODE_PATTERN.test(code)) {
    fieldErrors.code =
      "Promo code must be 3–24 characters using letters, numbers, '-' or '_'.";
  }

  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (title.length < 2) {
    fieldErrors.title = "Title must be at least 2 characters.";
  } else if (title.length > 120) {
    fieldErrors.title = "Title must be 120 characters or fewer.";
  }

  let description: string | undefined;
  if (raw.description !== undefined && raw.description !== null) {
    if (typeof raw.description !== "string") {
      fieldErrors.description = "Description must be text.";
    } else {
      const trimmed = raw.description.trim();
      if (trimmed.length > 400) {
        fieldErrors.description = "Description must be 400 characters or fewer.";
      } else if (trimmed.length > 0) {
        description = trimmed;
      }
    }
  }

  const type = isDiscountType(raw.type) ? raw.type : undefined;
  if (!type) {
    fieldErrors.type = "Discount type must be 'percentage' or 'fixed'.";
  }

  const rawValue = raw.value;
  let value = 0;
  if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
    fieldErrors.value = "Discount value must be a valid number.";
  } else if (type === "percentage") {
    if (rawValue < 1 || rawValue > 90) {
      fieldErrors.value = "Percentage discount must be between 1 and 90.";
    } else {
      value = rawValue;
    }
  } else if (type === "fixed") {
    if (!Number.isInteger(rawValue) || rawValue < 100) {
      fieldErrors.value =
        "Fixed discount must be a whole pesewa amount of at least 100 (GH₵1.00).";
    } else {
      value = rawValue;
    }
  }

  const rawScope =
    raw.scope === undefined || raw.scope === "" ? "all" : raw.scope;
  let scope: DiscountScope = "all";
  if (!isDiscountScope(rawScope)) {
    fieldErrors.scope = "Scope must be 'all', 'category', or 'product'.";
  } else {
    scope = rawScope;
  }

  let targetCategory: string | undefined;
  if (raw.targetCategory !== undefined && raw.targetCategory !== null) {
    if (typeof raw.targetCategory !== "string") {
      fieldErrors.targetCategory = "Target category must be text.";
    } else {
      const trimmed = raw.targetCategory.trim();
      if (trimmed.length > 80) {
        fieldErrors.targetCategory =
          "Target category must be 80 characters or fewer.";
      } else if (trimmed.length > 0) {
        targetCategory = trimmed;
      }
    }
  }
  if (scope === "category" && !targetCategory) {
    fieldErrors.targetCategory =
      "Target category is required when scope is 'category'.";
  }

  let targetProductId: string | undefined;
  if (raw.targetProductId !== undefined && raw.targetProductId !== null) {
    if (typeof raw.targetProductId !== "string") {
      fieldErrors.targetProductId = "Target product ID must be text.";
    } else {
      const trimmed = raw.targetProductId.trim();
      if (trimmed.length > 120) {
        fieldErrors.targetProductId =
          "Target product ID must be 120 characters or fewer.";
      } else if (trimmed.length > 0) {
        targetProductId = trimmed;
      }
    }
  }
  if (scope === "product" && !targetProductId) {
    fieldErrors.targetProductId =
      "Target product ID is required when scope is 'product'.";
  }

  let minSubtotalMinor: number | undefined;
  if (
    raw.minSubtotalMinor !== undefined &&
    raw.minSubtotalMinor !== null &&
    raw.minSubtotalMinor !== ""
  ) {
    if (
      typeof raw.minSubtotalMinor !== "number" ||
      !Number.isInteger(raw.minSubtotalMinor) ||
      raw.minSubtotalMinor < 0
    ) {
      fieldErrors.minSubtotalMinor =
        "Minimum subtotal must be a non-negative integer in pesewas.";
    } else {
      minSubtotalMinor = raw.minSubtotalMinor;
    }
  }

  let active = true;
  if (raw.active !== undefined) {
    if (typeof raw.active !== "boolean") {
      fieldErrors.active = "Active flag must be a boolean.";
    } else {
      active = raw.active;
    }
  }

  let expiresAt: string | undefined;
  if (
    raw.expiresAt !== undefined &&
    raw.expiresAt !== null &&
    raw.expiresAt !== ""
  ) {
    if (typeof raw.expiresAt !== "string") {
      fieldErrors.expiresAt = "Expiry date must be a valid ISO date string.";
    } else {
      const trimmed = raw.expiresAt.trim();
      const parsed = Date.parse(trimmed);
      if (Number.isNaN(parsed)) {
        fieldErrors.expiresAt = "Expiry date must be a valid ISO date string.";
      } else {
        expiresAt = new Date(parsed).toISOString();
      }
    }
  }

  const errorKeys = Object.keys(fieldErrors);
  if (errorKeys.length > 0 || !type) {
    return {
      ok: false,
      error: fieldErrors[errorKeys[0]] ?? "Invalid discount payload.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      code,
      title,
      ...(description ? { description } : {}),
      type,
      value,
      scope,
      ...(scope === "category" && targetCategory ? { targetCategory } : {}),
      ...(scope === "product" && targetProductId ? { targetProductId } : {}),
      ...(minSubtotalMinor !== undefined ? { minSubtotalMinor } : {}),
      active,
      ...(expiresAt ? { expiresAt } : {}),
    },
  };
}

/**
 * Computes the integer minor-unit (pesewas) discount for a given order subtotal.
 * Caps the discount at `subtotalMinor` and returns `0` when inactive, expired,
 * or below `minSubtotalMinor`.
 */
export function computeDiscountMinor(
  rule: DiscountRule,
  subtotalMinor: number,
  nowMs: number = Date.now()
): number {
  if (!rule.active) return 0;
  if (isDiscountExpired(rule, nowMs)) return 0;
  if (!Number.isFinite(subtotalMinor) || subtotalMinor <= 0) return 0;

  const safeSubtotal = Math.floor(subtotalMinor);
  if (
    rule.minSubtotalMinor !== undefined &&
    safeSubtotal < rule.minSubtotalMinor
  ) {
    return 0;
  }

  const rawDiscount =
    rule.type === "percentage"
      ? Math.round((safeSubtotal * rule.value) / 100)
      : Math.floor(rule.value);

  if (!Number.isFinite(rawDiscount) || rawDiscount <= 0) return 0;
  return Math.min(safeSubtotal, rawDiscount);
}
