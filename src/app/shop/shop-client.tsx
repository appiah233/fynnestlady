"use client";

import { Suspense, useMemo, useState, useTransition } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { RotateCcw, Search, X } from "lucide-react";
import { ProductGrid } from "@/components/shop/product-grid";
import { MobileFilterDrawer } from "@/components/shop/mobile-filter-drawer";
import {
  CONCERN_LABELS,
  type Product,
  type ProductConcern,
  type SkinType,
} from "@/lib/data/products";

const PAGE_SIZE = 12;

type SortOption = "featured" | "price-asc" | "price-desc" | "name-asc";

const SORT_LABELS: Record<SortOption, string> = {
  featured: "Featured",
  "price-asc": "Price: Low to High",
  "price-desc": "Price: High to Low",
  "name-asc": "Name: A–Z",
};

const BASE_CATEGORIES = ["Body Care", "Moisturisers", "Cleansers", "Treatments"];

const CONCERN_DESCRIPTIONS: Record<string, string> = {
  "acne-breakouts":
    "Targeted routines and gentle cleansers formulated for blemish-prone and breakout-prone skin.",
  "dark-spots":
    "Tone-evening care designed to help visibly reduce the appearance of hyperpigmentation and dark marks.",
  "uneven-tone":
    "Consistent brightening and barrier-supportive formulas for a balanced, even-looking complexion.",
  blemishes:
    "Clarifying treatments and soothing hydration to support clearer-looking skin without harshness.",
  radiance:
    "Antioxidant and moisture-replenishing care to restore a healthy, luminous Fynnest Glow.",
  everyday:
    "Foundational daily cleansers, moisturisers, and sun protection for resilient skin maintenance.",
};

export function ShopClient({ products }: { products: Product[] }) {
  return (
    <Suspense
      fallback={
        <div className="container-page py-16">
          <p className="text-body text-ink-muted" role="status">
            Loading shop collection…
          </p>
        </div>
      }
    >
      <ShopPageContent products={products} />
    </Suspense>
  );
}

function ShopPageContent({ products: catalogue }: { products: Product[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [loading, startTransition] = useTransition();

  const view = searchParams.get("view") === "concern" ? "concern" : "products";
  const concern = searchParams.get("concern") as ProductConcern | null;
  const category = searchParams.get("category") || undefined;
  const skinType = searchParams.get("skinType") as SkinType | null;
  const availability = searchParams.get("availability") || undefined;
  const sort = (searchParams.get("sort") as SortOption) ?? "featured";
  const page = Math.max(
    Number.parseInt(searchParams.get("page") ?? "", 10) || 1,
    1
  );

  const [searchQuery, setSearchQuery] = useState(
    () => searchParams.get("q") ?? ""
  );

  const categoryOptions = useMemo(() => {
    const dynamic = catalogue
      .map((p) => p.category)
      .filter((c): c is string => Boolean(c));
    return [...new Set([...BASE_CATEGORIES, ...dynamic])];
  }, [catalogue]);

  const concernOptions = Object.entries(CONCERN_LABELS) as Array<
    [ProductConcern, string]
  >;

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    let list = [...catalogue];

    if (normalizedQuery) {
      list = list.filter((p) => {
        const haystack = [
          p.name,
          p.subtitle ?? "",
          p.category,
          p.description,
          ...(p.keyIngredients ?? []),
          ...(p.benefits ?? []),
          ...(p.concerns ?? []).map((c) => CONCERN_LABELS[c] ?? c),
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      });
    }

    if (concern) {
      list = list.filter((p) => p.concerns.includes(concern));
    }
    if (category) {
      list = list.filter((p) => p.category === category);
    }
    if (skinType) {
      list = list.filter((p) => p.skinTypes.includes(skinType));
    }
    if (availability === "in-stock") {
      list = list.filter((p) => p.stockStatus === "in-stock");
    } else if (availability === "low") {
      list = list.filter((p) => p.stockStatus === "low");
    } else if (availability === "out-of-stock") {
      list = list.filter((p) => p.stockStatus === "out-of-stock");
    }

    list.sort((a, b) => {
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "price-desc") return b.price - a.price;
      if (sort === "name-asc") return a.name.localeCompare(b.name);
      return 0;
    });

    return list;
  }, [
    catalogue,
    normalizedQuery,
    concern,
    category,
    skinType,
    availability,
    sort,
  ]);

  const totalPages = Math.ceil(filteredProducts.length / PAGE_SIZE);
  const currentPage = Math.min(page, totalPages || 1);
  const paged = filteredProducts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const activeFilterItems: Array<{ key: string; label: string }> = [
    ...(normalizedQuery
      ? [{ key: "q", label: `Search: "${searchQuery.trim()}"` }]
      : []),
    ...(concern
      ? [{ key: "concern", label: CONCERN_LABELS[concern] ?? concern }]
      : []),
    ...(category ? [{ key: "category", label: category }] : []),
    ...(skinType
      ? [
          {
            key: "skinType",
            label: `Skin: ${skinType.charAt(0).toUpperCase() + skinType.slice(1)}`,
          },
        ]
      : []),
    ...(availability
      ? [{ key: "availability", label: `Status: ${availability}` }]
      : []),
  ];

  const isFiltered = activeFilterItems.length > 0 || sort !== "featured";

  const updateParam = (key: string, value: string) => {
    if (key === "q") {
      setSearchQuery(value);
      return;
    }
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    if (key !== "view") params.set("page", "1");
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`);
    });
  };

  const resetAllFilters = () => {
    setSearchQuery("");
    const params = new URLSearchParams();
    if (view === "concern") params.set("view", "concern");
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname);
    });
  };

  const setQuery = (key: string, value: string): string => {
    const params = new URLSearchParams(searchParams.toString());
    params.set(key, value);
    return `${pathname}?${params.toString()}`;
  };

  return (
    <div>
      <section className="border-b border-hairline bg-surface-raised">
        <div className="container-page py-10 sm:py-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-[44rem] space-y-3">
              <p className="m-0 text-utility font-bold uppercase tracking-[0.16em] text-primary">
                Fynnestlady Collection
              </p>
              <h1 className="font-display text-heading m-0">
                {view === "concern"
                  ? "Shop Skincare by Concern"
                  : concern && CONCERN_LABELS[concern]
                    ? CONCERN_LABELS[concern]
                    : category
                      ? category
                      : "Shop All Skincare"}
              </h1>
              <p className="m-0 text-body text-ink-muted">
                {view === "concern"
                  ? "Begin with what your skin needs most. Explore concern-focused collections designed for clarity, comfort, and radiant skin."
                  : "Personalised skincare formulated with 12 years of experience in acne care and complexion improvement."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div
                className="inline-flex rounded-sm border border-hairline bg-surface-panel p-1"
                role="group"
                aria-label="Shop view mode"
              >
                <button
                  type="button"
                  onClick={() => updateParam("view", "products")}
                  aria-pressed={view === "products"}
                  className={[
                    "min-h-10 rounded-sm px-3.5 py-1.5 text-utility font-bold transition-colors",
                    view === "products"
                      ? "bg-primary text-primary-foreground"
                      : "text-ink hover:bg-surface-muted",
                  ].join(" ")}
                >
                  All Products
                </button>
                <button
                  type="button"
                  onClick={() => updateParam("view", "concern")}
                  aria-pressed={view === "concern"}
                  className={[
                    "min-h-10 rounded-sm px-3.5 py-1.5 text-utility font-bold transition-colors",
                    view === "concern"
                      ? "bg-primary text-primary-foreground"
                      : "text-ink hover:bg-surface-muted",
                  ].join(" ")}
                >
                  By Concern
                </button>
              </div>

              <MobileFilterDrawer />
            </div>
          </div>

          {view === "products" && (
            <div className="mt-8 space-y-5 border-t border-hairline pt-6">
              {/* Search + Sort bar */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-md">
                  <label htmlFor="shop-search-input" className="sr-only">
                    Search products by name, ingredient, or benefit
                  </label>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="shop-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by product, ingredient, or benefit…"
                    className="ui-field__input pl-10 pr-10"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="shop-sort-select"
                      className="text-caption font-bold text-ink-muted"
                    >
                      Sort:
                    </label>
                    <select
                      id="shop-sort-select"
                      value={sort}
                      onChange={(e) => updateParam("sort", e.target.value)}
                      className="min-h-11 rounded-sm border border-[#8d8279] bg-surface-panel px-3 py-2 text-utility font-bold text-ink"
                    >
                      {(
                        Object.entries(SORT_LABELS) as Array<
                          [SortOption, string]
                        >
                      ).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {isFiltered && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="ui-button px-3.5 py-2 text-caption"
                      data-variant="quiet"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reset filters</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Category filter pills */}
              <div className="space-y-2">
                <p className="m-0 text-caption font-bold uppercase tracking-wider text-ink-muted">
                  Category
                </p>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Filter by category"
                >
                  <button
                    type="button"
                    onClick={() => updateParam("category", "")}
                    aria-pressed={!category}
                    className={[
                      "min-h-11 rounded-full border px-4 py-1.5 text-caption font-bold transition-colors",
                      !category
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-hairline bg-surface-panel text-ink hover:border-primary hover:text-primary",
                    ].join(" ")}
                  >
                    All
                  </button>
                  {categoryOptions.map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => updateParam("category", active ? "" : cat)}
                        aria-pressed={active}
                        className={[
                          "min-h-11 rounded-full border px-4 py-1.5 text-caption font-bold transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-hairline bg-surface-panel text-ink hover:border-primary hover:text-primary",
                        ].join(" ")}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Concern filter pills */}
              <div className="space-y-2">
                <p className="m-0 text-caption font-bold uppercase tracking-wider text-ink-muted">
                  Skin Concern
                </p>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Filter by skin concern"
                >
                  <button
                    type="button"
                    onClick={() => updateParam("concern", "")}
                    aria-pressed={!concern}
                    className={[
                      "min-h-11 rounded-full border px-4 py-1.5 text-caption font-bold transition-colors",
                      !concern
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-hairline bg-surface-panel text-ink hover:border-accent hover:text-accent",
                    ].join(" ")}
                  >
                    All Concerns
                  </button>
                  {concernOptions.map(([key, label]) => {
                    const active = concern === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          updateParam("concern", active ? "" : key)
                        }
                        aria-pressed={active}
                        className={[
                          "min-h-11 rounded-full border px-4 py-1.5 text-caption font-bold transition-colors",
                          active
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-hairline bg-surface-panel text-ink hover:border-accent hover:text-accent",
                        ].join(" ")}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Matching count & active filter chips */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
                <p
                  className="m-0 text-body-sm font-bold text-ink"
                  role="status"
                  aria-live="polite"
                >
                  Showing {paged.length} of {filteredProducts.length} matching
                  product{filteredProducts.length !== 1 ? "s" : ""}
                  {filteredProducts.length !== catalogue.length
                    ? ` (out of ${catalogue.length} total)`
                    : ""}
                </p>

                {activeFilterItems.length > 0 && (
                  <div
                    className="flex flex-wrap items-center gap-2"
                    aria-label="Active filters"
                  >
                    {activeFilterItems.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => updateParam(item.key, "")}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-primary/30 bg-primary-soft px-3 py-1 text-caption font-bold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                      >
                        <span>{item.label}</span>
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="sr-only">
                          Remove {item.label} filter
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="container-page py-12 sm:py-16">
        {view === "concern" ? (
          <ConcernView
            onSelectConcern={(c) => {
              const params = new URLSearchParams(searchParams.toString());
              params.set("concern", c);
              params.set("view", "products");
              params.set("page", "1");
              router.replace(`${pathname}?${params.toString()}`);
            }}
          />
        ) : (
          <>
            <ProductGrid products={paged} loading={loading} />
            {paged.length === 0 && isFiltered && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ui-button"
                  data-variant="secondary"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset filters</span>
                </button>
              </div>
            )}
          </>
        )}

        {view === "products" && totalPages > 1 && (
          <nav
            aria-label="Shop pagination"
            className="mt-12 flex items-center justify-between gap-4 border-t border-hairline pt-8"
          >
            {currentPage > 1 ? (
              <Link
                href={setQuery("page", String(currentPage - 1))}
                prefetch
                className="ui-button"
                data-variant="secondary"
              >
                &larr; Previous
              </Link>
            ) : (
              <span />
            )}
            <span className="text-utility text-ink-muted">
              Page {currentPage} of {totalPages}
            </span>
            {currentPage < totalPages ? (
              <Link
                href={setQuery("page", String(currentPage + 1))}
                prefetch
                className="ui-button"
                data-variant="secondary"
              >
                Next &rarr;
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>
    </div>
  );
}

function ConcernView({
  onSelectConcern,
}: {
  onSelectConcern: (concern: ProductConcern) => void;
}) {
  const concerns = Object.entries(CONCERN_LABELS) as Array<
    [ProductConcern, string]
  >;

  return (
    <div className="space-y-10">
      <div className="max-w-[44rem] space-y-3">
        <h2 className="font-display text-subheading m-0">
          Explore by skin concern
        </h2>
        <p className="m-0 text-body text-ink-muted">
          Choose a concern to filter relevant skincare formulas. These categories
          are educational discovery starting points, not medical diagnoses.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {concerns.map(([concernKey, label]) => (
          <button
            key={concernKey}
            type="button"
            onClick={() => onSelectConcern(concernKey)}
            className="ui-card--panel flex flex-col justify-between gap-4 p-6 text-left shadow-sm transition-all duration-200 hover:border-primary hover:shadow-md sm:p-8"
          >
            <div className="space-y-2">
              <p className="m-0 text-caption font-bold uppercase tracking-wider text-primary">
                Concern Guide
              </p>
              <h3 className="font-display text-subheading m-0">{label}</h3>
              <p className="m-0 text-body-sm leading-relaxed text-ink-muted">
                {CONCERN_DESCRIPTIONS[concernKey] ??
                  `Explore products formulated for ${label.toLowerCase()}.`}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 pt-2 text-utility font-bold text-primary">
              View formulas <span aria-hidden="true">&rarr;</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
