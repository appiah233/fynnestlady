"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpDown,
  ChevronRight,
  MessageCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Truck,
  X,
} from "lucide-react";
import { ProductCard } from "@/components/ui/product-card";
import {
  CONCERN_LABELS,
  type Product,
  type ProductConcern,
  type SkinType,
} from "@/lib/data/products";

type SortOption = "featured" | "newest" | "price-asc" | "price-desc" | "name-asc";

const BASE_CATEGORIES = ["Body Care", "Moisturisers", "Cleansers", "Treatments"];

const SKIN_TYPES: Array<{ value: SkinType | ""; label: string }> = [
  { value: "", label: "All Skin Types" },
  { value: "dry", label: "Dry" },
  { value: "oily", label: "Oily" },
  { value: "combination", label: "Combination" },
  { value: "sensitive", label: "Sensitive" },
];

export type CatalogBrowserProps = {
  products: Product[];
  initialCategory?: string;
  initialConcern?: string;
  initialQuery?: string;
  heading?: string;
  subtitle?: string;
  showBreadcrumb?: boolean;
};

export function CatalogBrowser({
  products,
  initialCategory = "",
  initialConcern = "",
  initialQuery = "",
  heading = "Fynnestlady Skincare",
  subtitle = "Explore verified, herbal-inspired body care, moisturisers, cleansers, and toners crafted for your radiant glow across Ghana.",
  showBreadcrumb = true,
}: CatalogBrowserProps) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedConcern, setSelectedConcern] = useState<string>(initialConcern);
  const [selectedSkinType, setSelectedSkinType] = useState<SkinType | "">("");
  const [minPriceGhs, setMinPriceGhs] = useState("");
  const [maxPriceGhs, setMaxPriceGhs] = useState("");
  const [sort, setSort] = useState<SortOption>("featured");
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Keep state in sync when header navigation updates URL query params
  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setSelectedConcern(initialConcern);
  }, [initialConcern]);

  useEffect(() => {
    setSearchQuery(initialQuery);
  }, [initialQuery]);

  const categoryOptions = useMemo(() => {
    const dynamic = products
      .map((p) => p.category)
      .filter((c): c is string => Boolean(c));
    return [...new Set([...BASE_CATEGORIES, ...dynamic])];
  }, [products]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [products]);

  const concernOptions = Object.entries(CONCERN_LABELS) as Array<
    [ProductConcern, string]
  >;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const parsedMin = minPriceGhs.trim() !== "" ? Number(minPriceGhs) : null;
  const parsedMax = maxPriceGhs.trim() !== "" ? Number(maxPriceGhs) : null;

  const filteredProducts = useMemo(() => {
    let list = [...products];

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

    if (selectedCategory) {
      list = list.filter((p) => p.category === selectedCategory);
    }

    if (selectedConcern) {
      list = list.filter((p) =>
        p.concerns.includes(selectedConcern as ProductConcern)
      );
    }

    if (selectedSkinType) {
      list = list.filter(
        (p) =>
          p.skinTypes.includes(selectedSkinType) || p.skinTypes.includes("all")
      );
    }

    if (parsedMin !== null && !Number.isNaN(parsedMin) && parsedMin >= 0) {
      list = list.filter((p) => p.price / 100 >= parsedMin);
    }

    if (parsedMax !== null && !Number.isNaN(parsedMax) && parsedMax >= 0) {
      list = list.filter((p) => p.price / 100 <= parsedMax);
    }

    list.sort((a, b) => {
      if (sort === "newest") {
        const aNew = a.badge === "new" ? 1 : 0;
        const bNew = b.badge === "new" ? 1 : 0;
        return bNew - aNew;
      }
      if (sort === "price-asc") return a.price - b.price;
      if (sort === "price-desc") return b.price - a.price;
      if (sort === "name-asc") return a.name.localeCompare(b.name);
      return 0;
    });

    return list;
  }, [
    products,
    normalizedQuery,
    selectedCategory,
    selectedConcern,
    selectedSkinType,
    parsedMin,
    parsedMax,
    sort,
  ]);

  const activeFilters: Array<{ key: string; label: string; onClear: () => void }> =
    [
      ...(normalizedQuery
        ? [
            {
              key: "q",
              label: `Search: "${searchQuery.trim()}"`,
              onClear: () => setSearchQuery(""),
            },
          ]
        : []),
      ...(selectedCategory
        ? [
            {
              key: "category",
              label: selectedCategory,
              onClear: () => setSelectedCategory(""),
            },
          ]
        : []),
      ...(selectedConcern
        ? [
            {
              key: "concern",
              label:
                CONCERN_LABELS[selectedConcern as ProductConcern] ??
                selectedConcern,
              onClear: () => setSelectedConcern(""),
            },
          ]
        : []),
      ...(selectedSkinType
        ? [
            {
              key: "skinType",
              label: `Skin: ${selectedSkinType.charAt(0).toUpperCase() + selectedSkinType.slice(1)}`,
              onClear: () => setSelectedSkinType(""),
            },
          ]
        : []),
      ...(minPriceGhs || maxPriceGhs
        ? [
            {
              key: "price",
              label: `GH₵${minPriceGhs || "0"} – ${maxPriceGhs ? `GH₵${maxPriceGhs}` : "Any"}`,
              onClear: () => {
                setMinPriceGhs("");
                setMaxPriceGhs("");
              },
            },
          ]
        : []),
    ];

  const resetAllFilters = () => {
    setSearchQuery("");
    setSelectedCategory("");
    setSelectedConcern("");
    setSelectedSkinType("");
    setMinPriceGhs("");
    setMaxPriceGhs("");
    setSort("featured");
  };

  const togglePriceSort = () => {
    setSort((prev) => (prev === "price-asc" ? "price-desc" : "price-asc"));
  };

  const resultsLabel = selectedCategory
    ? selectedCategory
    : selectedConcern
      ? CONCERN_LABELS[selectedConcern as ProductConcern] ?? heading
      : heading;

  const filterSidebarContent = (
    <div className="space-y-6">
      {/* Search box */}
      <search className="space-y-2">
        <label
          htmlFor="catalog-search"
          className="block text-caption font-bold uppercase tracking-wider text-ink"
        >
          Search Collection
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            id="catalog-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products, ingredients…"
            className="ui-field__input min-h-11 !pl-9 !pr-9 text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </search>

      {/* Shop by Price */}
      <div className="space-y-3 border-t border-hairline pt-5">
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-caption font-bold uppercase tracking-wider text-ink">
            Shop by Price (GH₵)
          </h2>
          {(minPriceGhs || maxPriceGhs) && (
            <button
              type="button"
              onClick={() => {
                setMinPriceGhs("");
                setMaxPriceGhs("");
              }}
              className="text-caption font-bold text-primary hover:underline"
            >
              Clear
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="price-min-input" className="sr-only">
              Minimum price in Ghana cedis
            </label>
            <input
              id="price-min-input"
              type="number"
              min={0}
              inputMode="numeric"
              value={minPriceGhs}
              onChange={(e) => setMinPriceGhs(e.target.value)}
              placeholder="Min"
              className="ui-field__input min-h-10 px-2.5 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="price-max-input" className="sr-only">
              Maximum price in Ghana cedis
            </label>
            <input
              id="price-max-input"
              type="number"
              min={0}
              inputMode="numeric"
              value={maxPriceGhs}
              onChange={(e) => setMaxPriceGhs(e.target.value)}
              placeholder="Max"
              className="ui-field__input min-h-10 px-2.5 py-1.5 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Shop by Category */}
      <div className="space-y-2.5 border-t border-hairline pt-5">
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-caption font-bold uppercase tracking-wider text-ink">
            Shop by Category
          </h2>
          {selectedCategory && (
            <button
              type="button"
              onClick={() => setSelectedCategory("")}
              className="text-caption font-bold text-primary hover:underline"
            >
              Clear
            </button>
          )}
        </div>
        <div className="flex flex-col gap-1" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setSelectedCategory("")}
            aria-pressed={!selectedCategory}
            className={[
              "flex min-h-10 items-center justify-between rounded-lg px-3 py-1.5 text-left text-sm transition-colors",
              !selectedCategory
                ? "bg-primary-soft font-bold text-primary"
                : "text-ink hover:bg-surface-muted",
            ].join(" ")}
          >
            <span>All Products</span>
            <span className="text-caption opacity-75">{products.length}</span>
          </button>
          {categoryOptions.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(active ? "" : cat)}
                aria-pressed={active}
                className={[
                  "flex min-h-10 items-center justify-between rounded-lg px-3 py-1.5 text-left text-sm transition-colors",
                  active
                    ? "bg-primary-soft font-bold text-primary"
                    : "text-ink hover:bg-surface-muted",
                ].join(" ")}
              >
                <span>{cat}</span>
                <span className="text-caption opacity-75">
                  {categoryCounts[cat] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Shop by Skin Concern */}
      <div className="space-y-2.5 border-t border-hairline pt-5">
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-caption font-bold uppercase tracking-wider text-ink">
            Skin Concern
          </h2>
          {selectedConcern && (
            <button
              type="button"
              onClick={() => setSelectedConcern("")}
              className="text-caption font-bold text-primary hover:underline"
            >
              Clear
            </button>
          )}
        </div>
        <div className="flex flex-col gap-1" role="group" aria-label="Filter by skin concern">
          {concernOptions.map(([key, label]) => {
            const active = selectedConcern === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedConcern(active ? "" : key)}
                aria-pressed={active}
                className={[
                  "flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-sm transition-colors",
                  active
                    ? "bg-primary-soft font-bold text-primary"
                    : "text-ink hover:bg-surface-muted",
                ].join(" ")}
              >
                <span
                  className={[
                    "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[0.65rem]",
                    active
                      ? "border-primary bg-primary text-white"
                      : "border-border-strong bg-white",
                  ].join(" ")}
                  aria-hidden="true"
                >
                  {active ? "✓" : ""}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Skin Type */}
      <div className="space-y-2.5 border-t border-hairline pt-5">
        <h2 className="m-0 text-caption font-bold uppercase tracking-wider text-ink">
          Skin Type
        </h2>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by skin type">
          {SKIN_TYPES.map((st) => {
            const active = selectedSkinType === st.value;
            return (
              <button
                key={st.value || "all"}
                type="button"
                onClick={() => setSelectedSkinType(st.value)}
                aria-pressed={active}
                className={[
                  "min-h-9 rounded-full border px-3 py-1 text-caption font-semibold transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-hairline bg-surface-panel text-ink hover:border-primary hover:text-primary",
                ].join(" ")}
              >
                {st.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div>
      {/* Full-Width Light Editorial Banner (Oraimo Daily Deals style) */}
      <section className="border-b border-black/5 bg-gradient-to-r from-[#f4f2ef] via-[#faf8f5] to-[#efe8e1]">
        <div className="container-page py-8 sm:py-10 lg:py-12">
          <div className="grid items-center gap-6 md:grid-cols-12">
            <div className="space-y-4 md:col-span-7">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-hairline bg-white/90 py-1.5 pl-2 pr-4 shadow-sm">
                <div className="relative h-8 w-8 overflow-hidden rounded-full border border-hairline bg-white">
                  <Image
                    src="/brand/fynnestlady-logo.jpeg"
                    alt="Fynnestlady Skincare logo"
                    fill
                    sizes="32px"
                    className="object-contain p-0.5"
                  />
                </div>
                <span className="text-caption font-bold tracking-wide text-primary">
                  You&rsquo;re the Fynnest&hellip;Be it.
                </span>
              </div>

              <h1 className="font-display m-0 text-[clamp(2rem,4vw,3.15rem)] leading-[1.08] text-ink">
                {heading}
              </h1>

              <p className="m-0 max-w-[36rem] text-body-sm text-ink-muted sm:text-body">
                {subtitle}
              </p>
            </div>

            <div className="md:col-span-5">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-black/5 bg-[#e9ddd0] shadow-sm md:aspect-[4/3]">
                <Image
                  src="/images/campaign-hero.png"
                  alt="Fynnestlady Skincare radiant complexion campaign"
                  fill
                  priority
                  sizes="(max-width: 767px) 100vw, 42vw"
                  className="object-cover object-[28%_center] md:object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Item Horizontal Trust Bar */}
      <div className="border-b border-black/5 bg-[#f7f6f4] py-3.5">
        <div className="container-page grid gap-3 text-caption text-ink sm:grid-cols-3 sm:text-[0.84rem]">
          <div className="flex items-center gap-2.5 sm:justify-center">
            <Truck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="font-semibold">
              Nationwide delivery across Ghana
            </span>
          </div>
          <div className="flex items-center gap-2.5 sm:justify-center">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-accent"
              aria-hidden="true"
            />
            <span className="font-semibold">
              Verified skincare formulations
            </span>
          </div>
          <div className="flex items-center gap-2.5 sm:justify-center">
            <MessageCircle
              className="h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <Link
              href="/contact"
              className="font-semibold text-ink underline decoration-hairline underline-offset-4 hover:text-primary"
            >
              Personal skincare guidance &mdash; 12 years experience
            </Link>
          </div>
        </div>
      </div>

      {/* Main Catalog Area */}
      <section className="container-page py-6 sm:py-8">
        {showBreadcrumb && (
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-caption text-ink-muted"
          >
            <Link href="/" className="no-underline hover:text-primary">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-semibold text-ink">Skincare Collection</span>
            {selectedCategory && (
              <>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-semibold text-primary">
                  {selectedCategory}
                </span>
              </>
            )}
          </nav>
        )}

        {/* Filter + Sort Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
          <div className="flex items-center gap-2">
            {/* Desktop sidebar toggle */}
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen((prev) => !prev)}
              aria-expanded={desktopSidebarOpen}
              className="hidden min-h-11 items-center gap-2 rounded-lg border border-hairline bg-surface-panel px-4 py-2 text-sm font-bold text-ink transition-colors hover:border-primary hover:text-primary lg:inline-flex"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filter</span>
              {activeFilters.length > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[0.7rem] text-white">
                  {activeFilters.length}
                </span>
              )}
            </button>

            {/* Mobile filter drawer toggle */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-hairline bg-surface-panel px-4 py-2 text-sm font-bold text-ink transition-colors hover:border-primary hover:text-primary lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filter</span>
              {activeFilters.length > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[0.7rem] text-white">
                  {activeFilters.length}
                </span>
              )}
            </button>
          </div>

          {/* Inline sort controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="hidden items-center gap-1 sm:flex"
              role="group"
              aria-label="Quick sort options"
            >
              <button
                type="button"
                onClick={() => setSort("featured")}
                aria-pressed={sort === "featured"}
                className={[
                  "min-h-10 rounded-lg px-3 py-1.5 text-caption font-bold transition-colors",
                  sort === "featured"
                    ? "bg-primary-soft text-primary"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                ].join(" ")}
              >
                Featured
              </button>
              <button
                type="button"
                onClick={() => setSort("newest")}
                aria-pressed={sort === "newest"}
                className={[
                  "min-h-10 rounded-lg px-3 py-1.5 text-caption font-bold transition-colors",
                  sort === "newest"
                    ? "bg-primary-soft text-primary"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                ].join(" ")}
              >
                Newest
              </button>
              <button
                type="button"
                onClick={togglePriceSort}
                aria-pressed={sort === "price-asc" || sort === "price-desc"}
                className={[
                  "inline-flex min-h-10 items-center gap-1 rounded-lg px-3 py-1.5 text-caption font-bold transition-colors",
                  sort === "price-asc" || sort === "price-desc"
                    ? "bg-primary-soft text-primary"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                ].join(" ")}
              >
                <span>Price</span>
                <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="catalog-sort-select" className="sr-only">
                Sort products
              </label>
              <select
                id="catalog-sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="min-h-11 rounded-lg border border-hairline bg-surface-panel px-3 py-2 text-caption font-bold text-ink"
              >
                <option value="featured">Recommended</option>
                <option value="newest">Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A–Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Mobile collapsible filter panel */}
        {mobileFiltersOpen && (
          <div className="mt-4 rounded-xl border border-hairline bg-surface-panel p-5 shadow-sm lg:hidden">
            <div className="mb-4 flex items-center justify-between border-b border-hairline pb-3">
              <p className="m-0 text-sm font-bold text-ink">Filter Products</p>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {filterSidebarContent}
          </div>
        )}

        {/* Desktop 2-Column Layout */}
        <div
          className={[
            "grid gap-8 pt-6",
            desktopSidebarOpen ? "lg:grid-cols-[240px_1fr]" : "grid-cols-1",
          ].join(" ")}
        >
          {desktopSidebarOpen && (
            <aside
              aria-label="Catalog filters"
              className="hidden self-start rounded-xl border border-hairline bg-surface-panel p-5 shadow-sm lg:block"
            >
              {filterSidebarContent}
            </aside>
          )}

          {/* Right Product Grid */}
          <div className="min-w-0 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p
                className="m-0 text-body-sm font-bold text-ink"
                role="status"
                aria-live="polite"
              >
                {filteredProducts.length}{" "}
                {filteredProducts.length === 1 ? "Result" : "Results"} for
                &ldquo;{resultsLabel}&rdquo;
              </p>

              {activeFilters.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {activeFilters.map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={f.onClear}
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-primary/30 bg-primary-soft px-3 py-1 text-caption font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                    >
                      <span>{f.label}</span>
                      <X className="h-3 w-3" aria-hidden="true" />
                      <span className="sr-only">Remove {f.label} filter</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="text-caption font-bold text-ink-muted underline hover:text-primary"
                  >
                    Clear all
                  </button>
                </div>
              )}
            </div>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="ui-empty bg-surface-panel">
                <h2 className="font-display text-subheading mb-2 mt-0">
                  No matching skincare products found
                </h2>
                <p className="mx-auto mb-5 max-w-[30rem] text-body-sm text-ink-muted">
                  Try adjusting your price range, category, or search term to
                  explore all verified Fynnestlady formulations.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="ui-button"
                  data-variant="primary"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Reset all filters</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
