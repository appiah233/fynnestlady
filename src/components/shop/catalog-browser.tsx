"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { protectedPhotoSrc } from "@/lib/data/catalogue-images";
import Link from "next/link";
import {
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Globe,
  Leaf,
  MessageCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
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

const SKIN_TYPE_OPTIONS: Array<{ value: SkinType; label: string }> = [
  { value: "all", label: "All Skin Types" },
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
  subtitle = "Explore verified, herbal-inspired body care, moisturisers, cleansers, and toners delivered across Ghana and internationally.",
  showBreadcrumb = true,
}: CatalogBrowserProps) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    initialCategory ? [initialCategory] : []
  );
  const [selectedConcerns, setSelectedConcerns] = useState<string[]>(
    initialConcern ? [initialConcern] : []
  );
  const [selectedSkinTypes, setSelectedSkinTypes] = useState<SkinType[]>([]);
  const [minPriceGhs, setMinPriceGhs] = useState("");
  const [maxPriceGhs, setMaxPriceGhs] = useState("");
  const [sort, setSort] = useState<SortOption>("featured");
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Accordion open states (borderless Oraimo sidebar)
  const [openSections, setOpenSections] = useState({
    search: true,
    price: true,
    category: true,
    concern: true,
    skinType: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Sync URL filter props when navigating between categories
  useEffect(() => {
    setSelectedCategories(initialCategory ? [initialCategory] : []);
  }, [initialCategory]);

  useEffect(() => {
    setSelectedConcerns(initialConcern ? [initialConcern] : []);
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

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleConcern = (concern: string) => {
    setSelectedConcerns((prev) =>
      prev.includes(concern)
        ? prev.filter((c) => c !== concern)
        : [...prev, concern]
    );
  };

  const toggleSkinType = (st: SkinType) => {
    setSelectedSkinTypes((prev) =>
      prev.includes(st) ? prev.filter((s) => s !== st) : [...prev, st]
    );
  };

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

    if (selectedCategories.length > 0) {
      list = list.filter((p) => selectedCategories.includes(p.category));
    }

    if (selectedConcerns.length > 0) {
      list = list.filter((p) =>
        selectedConcerns.some((c) => p.concerns.includes(c as ProductConcern))
      );
    }

    if (selectedSkinTypes.length > 0) {
      list = list.filter((p) =>
        selectedSkinTypes.some(
          (st) => p.skinTypes.includes(st) || p.skinTypes.includes("all")
        )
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
    selectedCategories,
    selectedConcerns,
    selectedSkinTypes,
    parsedMin,
    parsedMax,
    sort,
  ]);

  const activeFilterCount =
    (normalizedQuery ? 1 : 0) +
    selectedCategories.length +
    selectedConcerns.length +
    selectedSkinTypes.length +
    (minPriceGhs || maxPriceGhs ? 1 : 0);

  const resetAllFilters = () => {
    setSearchQuery("");
    setSelectedCategories([]);
    setSelectedConcerns([]);
    setSelectedSkinTypes([]);
    setMinPriceGhs("");
    setMaxPriceGhs("");
    setSort("featured");
  };

  const togglePriceSort = () => {
    setSort((prev) => (prev === "price-asc" ? "price-desc" : "price-asc"));
  };

  const resultsLabel =
    selectedCategories.length === 1 ? selectedCategories[0] : heading;

  const sidebarContent = (
    <div className="text-[#111111]">
      {/* 1. Search */}
      <div className="mb-5 border-b border-[#eeeeee] pb-5">
        <button
          type="button"
          onClick={() => toggleSection("search")}
          aria-expanded={openSections.search}
          className="flex w-full items-center justify-between text-[15px] font-medium text-[#111111]"
        >
          <span>Search</span>
          {openSections.search ? (
            <ChevronUp className="h-4 w-4 text-[#666666]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#666666]" aria-hidden="true" />
          )}
        </button>

        {openSections.search && (
          <search className="mt-3">
            <label htmlFor="catalog-search" className="sr-only">
              Search products, ingredients, or benefits
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#888888]"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search skincare…"
                className="h-10 w-full rounded-[6px] border border-[#dddddd] bg-white !pl-9 !pr-8 text-[14px] text-[#111111] placeholder:text-[#999999] focus:border-[#111111] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#888888] hover:text-[#111111]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </search>
        )}
      </div>

      {/* 2. Shop by Price */}
      <div className="mb-5 border-b border-[#eeeeee] pb-5">
        <button
          type="button"
          onClick={() => toggleSection("price")}
          aria-expanded={openSections.price}
          className="flex w-full items-center justify-between text-[15px] font-medium text-[#111111]"
        >
          <span>Shop by Price</span>
          {openSections.price ? (
            <ChevronUp className="h-4 w-4 text-[#666666]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#666666]" aria-hidden="true" />
          )}
        </button>

        {openSections.price && (
          <div className="mt-3">
            <div className="flex items-center gap-2">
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
                placeholder="Min 0"
                className="h-10 w-full rounded-[6px] border border-[#dddddd] bg-white px-3 text-[14px] text-[#111111] placeholder:text-[#999999] focus:border-[#111111] focus:outline-none"
              />
              <span className="text-[#999999]" aria-hidden="true">
                –
              </span>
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
                placeholder="Max 500"
                className="h-10 w-full rounded-[6px] border border-[#dddddd] bg-white px-3 text-[14px] text-[#111111] placeholder:text-[#999999] focus:border-[#111111] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setMinPriceGhs("");
                setMaxPriceGhs("");
              }}
              className="mt-3 text-[13px] font-normal text-[#111111] underline underline-offset-2 hover:text-[#7c184a]"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* 3. Shop by Category */}
      <div className="mb-5 border-b border-[#eeeeee] pb-5">
        <button
          type="button"
          onClick={() => toggleSection("category")}
          aria-expanded={openSections.category}
          className="flex w-full items-center justify-between text-[15px] font-medium text-[#111111]"
        >
          <span>Shop by Category</span>
          {openSections.category ? (
            <ChevronUp className="h-4 w-4 text-[#666666]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#666666]" aria-hidden="true" />
          )}
        </button>

        {openSections.category && (
          <div className="mt-3 space-y-2.5">
            {categoryOptions.map((cat) => {
              const checked = selectedCategories.includes(cat);
              return (
                <label
                  key={cat}
                  className="flex cursor-pointer items-center justify-between gap-2 text-[14px] text-[#333333] hover:text-[#111111]"
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(cat)}
                      className="h-4 w-4 rounded-[3px] border border-[#cccccc] accent-[#111111]"
                    />
                    <span>{cat}</span>
                  </span>
                  <span className="text-[12px] text-[#888888]">
                    ({categoryCounts[cat] ?? 0})
                  </span>
                </label>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedCategories([])}
              className="mt-1 text-[13px] font-normal text-[#111111] underline underline-offset-2 hover:text-[#7c184a]"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* 4. Shop by Skin Concern */}
      <div className="mb-5 border-b border-[#eeeeee] pb-5">
        <button
          type="button"
          onClick={() => toggleSection("concern")}
          aria-expanded={openSections.concern}
          className="flex w-full items-center justify-between text-[15px] font-medium text-[#111111]"
        >
          <span>Shop by Skin Concern</span>
          {openSections.concern ? (
            <ChevronUp className="h-4 w-4 text-[#666666]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#666666]" aria-hidden="true" />
          )}
        </button>

        {openSections.concern && (
          <div className="mt-3 space-y-2.5">
            {concernOptions.map(([key, label]) => {
              const checked = selectedConcerns.includes(key);
              return (
                <label
                  key={key}
                  className="flex cursor-pointer items-center gap-2.5 text-[14px] text-[#333333] hover:text-[#111111]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleConcern(key)}
                    className="h-4 w-4 rounded-[3px] border border-[#cccccc] accent-[#111111]"
                  />
                  <span>{label}</span>
                </label>
              );
            })}
            <button
              type="button"
              onClick={() => setSelectedConcerns([])}
              className="mt-1 text-[13px] font-normal text-[#111111] underline underline-offset-2 hover:text-[#7c184a]"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* 5. Shop by Skin Type */}
      <div className="mb-6 border-b border-[#eeeeee] pb-5">
        <button
          type="button"
          onClick={() => toggleSection("skinType")}
          aria-expanded={openSections.skinType}
          className="flex w-full items-center justify-between text-[15px] font-medium text-[#111111]"
        >
          <span>Shop by Skin Type</span>
          {openSections.skinType ? (
            <ChevronUp className="h-4 w-4 text-[#666666]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#666666]" aria-hidden="true" />
          )}
        </button>

        {openSections.skinType && (
          <div className="mt-3 space-y-2.5">
            {SKIN_TYPE_OPTIONS.map((st) => {
              const checked = selectedSkinTypes.includes(st.value);
              return (
                <label
                  key={st.value}
                  className="flex cursor-pointer items-center gap-2.5 text-[14px] text-[#333333] hover:text-[#111111]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSkinType(st.value)}
                    className="h-4 w-4 rounded-[3px] border border-[#cccccc] accent-[#111111]"
                  />
                  <span>{st.label}</span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom full-width Clear All pill */}
      <button
        type="button"
        onClick={resetAllFilters}
        className="w-full rounded-full border border-[#111111] py-2.5 text-[14px] font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
      >
        Clear All
      </button>
    </div>
  );

  return (
    <div className="bg-white">
      {/* Full-Bleed High-Resolution Luxury Editorial Hero Banner */}
      <section
        aria-labelledby="catalog-hero-title"
        className="relative overflow-hidden bg-[#f2f0ec] md:flex md:min-h-[390px] md:items-center lg:min-h-[430px]"
      >
        <div className="relative aspect-[2.25] md:absolute md:inset-0 md:aspect-auto">
          <Image
            src={protectedPhotoSrc("/images/hero-banner-luxury.jpg")}
            alt="Fynnestlady Skincare radiant editorial campaign"
            fill
            priority
            quality={95}
            sizes="100vw"
            className="object-cover object-[center_24%] md:object-[78%_16%] lg:object-[100%_14%]"
          />
        </div>
        {/* Subtle directional scrim for guaranteed WCAG contrast on left copy */}
        <div
          aria-hidden="true"
          className="absolute inset-0 hidden bg-gradient-to-r from-[#f7f5f2]/95 via-[#f7f5f2]/55 to-transparent md:block lg:from-[#f7f5f2]/85 lg:via-[#f7f5f2]/35"
        />

        <div className="container-page relative z-10 py-5 md:py-12 lg:py-14">
          <div className="max-w-[580px] space-y-3.5 md:space-y-5">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-black/10 bg-white/85 py-1.5 pl-1.5 pr-4 shadow-xs backdrop-blur-md">
              <div className="relative h-7 w-7 overflow-hidden rounded-full bg-white">
                <Image
                  src="/brand/fynnestlady-logo.jpeg"
                  alt="Fynnestlady Skincare logo"
                  fill
                  sizes="28px"
                  className="object-contain p-0.5"
                />
              </div>
              <span className="text-[12px] font-medium tracking-[0.01em] text-[#7c184a]">
                You&rsquo;re the Fynnest&hellip;Be it.
              </span>
            </div>

            <div className="space-y-2.5">
              <h1 id="catalog-hero-title" className="m-0 text-[clamp(1.75rem,8vw,2.125rem)] font-semibold leading-[1.06] tracking-[-0.025em] text-[#111111] md:text-[46px] lg:text-[52px]">
                {heading}
              </h1>
              <p className="m-0 max-w-[500px] text-[15px] font-normal leading-relaxed text-[#2d2d2d] sm:text-[16px]">
                {subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#catalog-grid"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-[14px] font-medium !text-white no-underline shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#7c184a] hover:!text-white"
              >
                <span>Shop Collection</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link
                href="/contact?topic=skincare-routine"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-black/15 bg-white/85 px-6 text-[14px] font-medium !text-[#111111] no-underline backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#111111] hover:bg-white"
              >
                <MessageCircle className="h-4 w-4 text-[#7c184a]" aria-hidden="true" />
                <span>Skincare Consultation</span>
              </Link>
            </div>

            <div className="hidden flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-[12px] font-medium text-[#444444] md:flex">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#7c184a]" aria-hidden="true" />
                {products.length} Verified Formulations
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8a651c]" aria-hidden="true" />
                Ghana &amp; International Delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#111111]" aria-hidden="true" />
                12 Years Experience
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Static on mobile; marquee on larger screens with motion enabled. */}
      <section
        aria-label="Fynnestlady store promises"
        className="border-b border-[#eeeeee] bg-[#f9f9f9] py-3.5"
      >
        <div className="trust-marquee-wrap">
          <div className="trust-marquee-track text-[13px] font-medium text-[#111111]">
            {[0, 1].map((dupIndex) => (
              <div
                key={dupIndex}
                aria-hidden={dupIndex === 1 ? "true" : undefined}
                className={[
                  "trust-marquee-items grid min-w-0 grid-cols-2 gap-3",
                  dupIndex === 1 ? "trust-marquee-dup" : "",
                ].join(" ")}
              >
                <div className="flex min-w-0 items-start gap-2 md:items-center">
                  <Globe
                    className="h-4 w-4 shrink-0 stroke-[1.7] text-[#7c184a]"
                    aria-hidden="true"
                  />
                  <span>Ghana &amp; International Delivery</span>
                </div>
                <span className="trust-marquee-separator text-[#cccccc]" aria-hidden="true">
                  &bull;
                </span>
                <div className="flex min-w-0 items-start gap-2 md:items-center">
                  <ShieldCheck
                    className="h-4 w-4 shrink-0 stroke-[1.7] text-[#7c184a]"
                    aria-hidden="true"
                  />
                  <span>Verified skincare formulations</span>
                </div>
                <span className="trust-marquee-separator text-[#cccccc]" aria-hidden="true">
                  &bull;
                </span>
                <div className="flex min-w-0 items-start gap-2 md:items-center">
                  <MessageCircle
                    className="h-4 w-4 shrink-0 stroke-[1.7] text-[#7c184a]"
                    aria-hidden="true"
                  />
                  <Link
                    href="/contact"
                    tabIndex={dupIndex === 1 ? -1 : undefined}
                    className="text-[#111111] no-underline hover:text-[#7c184a] hover:underline"
                  >
                    Personal skincare guidance &mdash; 12 years experience
                  </Link>
                </div>
                <span className="trust-marquee-separator text-[#cccccc]" aria-hidden="true">
                  &bull;
                </span>
                <div className="flex min-w-0 items-start gap-2 md:items-center">
                  <Leaf
                    className="h-4 w-4 shrink-0 stroke-[1.7] text-[#8a651c]"
                    aria-hidden="true"
                  />
                  <span>Curated herbal-inspired body &amp; facial care</span>
                </div>
                <span className="trust-marquee-separator text-[#cccccc]" aria-hidden="true">
                  &bull;
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main White Catalog Area */}
      <section className="container-page bg-white">
        {showBreadcrumb && (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 pt-5 pb-3 text-[13px] text-[#888888]"
          >
            <Link href="/" className="no-underline hover:text-[#111111]">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-[#111111]">Skincare Collection</span>
            {selectedCategories.length === 1 && (
              <>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="text-[#7c184a]">{selectedCategories[0]}</span>
              </>
            )}
          </nav>
        )}

        {/* Clean Borderless Filter + Sort Toolbar */}
        <div
          className={[
            "flex flex-wrap items-center justify-between gap-3 border-b border-[#eeeeee] py-3.5",
            !showBreadcrumb ? "pt-6" : "",
          ].join(" ")}
        >
          <div className="flex items-center">
            {/* Desktop sidebar toggle */}
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen((prev) => !prev)}
              aria-expanded={desktopSidebarOpen}
              className="hidden min-h-11 items-center gap-2 text-[14px] font-medium text-[#111111] transition-colors hover:text-[#7c184a] lg:inline-flex"
            >
              <SlidersHorizontal
                className="h-4 w-4 stroke-[1.75]"
                aria-hidden="true"
              />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#111111] px-1.5 text-[11px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>

            {/* Mobile filter toggle */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              aria-expanded={mobileFiltersOpen}
              className="inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-[#111111] transition-colors hover:text-[#7c184a] lg:hidden"
            >
              <SlidersHorizontal
                className="h-4 w-4 stroke-[1.75]"
                aria-hidden="true"
              />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#111111] px-1.5 text-[11px] font-semibold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Clean Borderless Sort Controls */}
          <div className="flex items-center gap-5 sm:gap-7">
            <button
              type="button"
              onClick={() => setSort("newest")}
              aria-pressed={sort === "newest"}
              className={[
                "hidden min-h-11 items-center text-[14px] transition-colors sm:inline-flex",
                sort === "newest"
                  ? "font-semibold text-[#111111]"
                  : "font-normal text-[#666666] hover:text-[#111111]",
              ].join(" ")}
            >
              Newest
            </button>

            <button
              type="button"
              onClick={togglePriceSort}
              aria-pressed={sort === "price-asc" || sort === "price-desc"}
              className={[
                "inline-flex min-h-11 items-center gap-1 text-[14px] transition-colors",
                sort === "price-asc" || sort === "price-desc"
                  ? "font-semibold text-[#111111]"
                  : "font-normal text-[#666666] hover:text-[#111111]",
              ].join(" ")}
            >
              <span>Price</span>
              <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <div className="relative inline-flex items-center">
              <label htmlFor="catalog-sort-select" className="sr-only">
                Sort products
              </label>
              <select
                id="catalog-sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="min-h-11 cursor-pointer appearance-none bg-transparent pr-5 text-[14px] font-medium text-[#111111] focus:outline-none"
              >
                <option value="featured">Recommend</option>
                <option value="newest">Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="name-asc">Name: A–Z</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-0 h-4 w-4 text-[#666666]"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* Mobile Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="border-b border-[#eeeeee] py-5 lg:hidden">
            <div className="mb-4 flex items-center justify-between">
              <p className="m-0 text-[15px] font-semibold text-[#111111]">
                Filters
              </p>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#666666] hover:text-[#111111]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {sidebarContent}
          </div>
        )}

        {/* 2-Column Main Catalog */}
        <div
          className={[
            "pt-6 pb-16",
            desktopSidebarOpen
              ? "lg:grid lg:grid-cols-[248px_1fr] lg:gap-10"
              : "",
          ].join(" ")}
        >
          {/* Borderless Left Accordion Sidebar */}
          {desktopSidebarOpen && (
            <aside aria-label="Catalog filters" className="hidden lg:block">
              {sidebarContent}
            </aside>
          )}

          {/* Right Product Grid */}
          <div id="catalog-grid" className="min-w-0 scroll-mt-24">
            <p
              className="mb-4 mt-0 text-[15px] font-medium text-[#111111]"
              role="status"
              aria-live="polite"
            >
              {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "Result" : "Results"} for &ldquo;
              {resultsLabel}&rdquo;
            </p>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-x-4 gap-y-6 min-[420px]:grid-cols-2 md:grid-cols-3 2xl:grid-cols-4">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="rounded-[12px] border border-dashed border-[#dddddd] px-6 py-12 text-center">
                <h2 className="m-0 mb-2 text-[18px] font-semibold text-[#111111]">
                  No matching skincare products found
                </h2>
                <p className="mx-auto mb-5 max-w-[30rem] text-[14px] text-[#666666]">
                  Try adjusting your price range, category, or search term to
                  explore all verified Fynnestlady formulations.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#111111] px-6 text-[14px] font-medium text-white transition-colors hover:bg-[#7c184a]"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
