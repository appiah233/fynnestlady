"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldAlert, Truck } from "lucide-react";
import { CONCERN_LABELS, type Product } from "@/lib/data/products";

type TabId = "details" | "ingredients" | "usage" | "safety";

const TABS: Array<{ id: TabId; label: string }> = [
  { id: "details", label: "Product Details" },
  { id: "ingredients", label: "Key Ingredients" },
  { id: "usage", label: "How to Use" },
  { id: "safety", label: "Safety & Delivery" },
];

export function ProductTabs({ product }: { product: Product }) {
  const [activeTab, setActiveTab] = useState<TabId>("details");

  const warningsText = Array.isArray(product.warnings)
    ? product.warnings.join(" ")
    : product.warnings;

  const sizesSummary =
    product.variants.map((v) => v.size).join(", ") || "Standard";
  const skusSummary =
    product.variants.map((v) => v.sku).join(", ") || product.id;

  return (
    <div className="space-y-8">
      {/* Oraimo-Style Underline Tab Bar */}
      <div
        role="tablist"
        aria-label="Product detail sections"
        className="flex gap-6 overflow-x-auto border-b border-[#e5e5e5] sm:gap-10"
      >
        {TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`pdp-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`pdp-panel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={[
                "relative shrink-0 whitespace-nowrap pb-3.5 text-[15px] transition-colors sm:text-[16px]",
                isActive
                  ? "font-semibold text-[#111111]"
                  : "font-normal text-[#666666] hover:text-[#111111]",
              ].join(" ")}
            >
              {tab.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#111111]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {activeTab === "details" && (
        <div
          id="pdp-panel-details"
          role="tabpanel"
          aria-labelledby="pdp-tab-details"
          className="grid gap-6 lg:grid-cols-12"
        >
          <div className="space-y-4 rounded-[12px] border border-[#eeeeee] bg-white p-6 sm:p-7 lg:col-span-7">
            <h3 className="m-0 text-[18px] font-semibold text-[#111111]">
              Product Feature
            </h3>
            <p className="m-0 text-[15px] leading-relaxed text-[#444444]">
              {product.description}
            </p>
            {product.benefits.length > 0 && (
              <ul className="m-0 space-y-2 pl-5 text-[14px] leading-relaxed text-[#555555]">
                {product.benefits.map((benefit) => (
                  <li key={benefit}>{benefit}</li>
                ))}
              </ul>
            )}
            {product.concerns.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {product.concerns.map((concern) => (
                  <Link
                    key={concern}
                    href={`/shop?concern=${concern}`}
                    className="rounded-full border border-[#eeeeee] bg-[#f9f9f9] px-3 py-1 text-[12px] font-medium text-[#333333] no-underline transition-colors hover:border-[#7c184a] hover:text-[#7c184a]"
                  >
                    {CONCERN_LABELS[concern]}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Oraimo-Style Product Parameter Specification Table */}
          <div className="space-y-4 rounded-[12px] border border-[#eeeeee] bg-white p-6 sm:p-7 lg:col-span-5">
            <h3 className="m-0 text-[18px] font-semibold text-[#111111]">
              Product Parameter
            </h3>
            <dl className="m-0 divide-y divide-[#eeeeee] text-[14px]">
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#666666]">Category</dt>
                <dd className="m-0 text-right font-medium text-[#111111]">
                  {product.category}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#666666]">Available Size</dt>
                <dd className="m-0 text-right font-medium text-[#111111]">
                  {sizesSummary}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#666666]">SKU</dt>
                <dd className="m-0 text-right font-medium text-[#111111]">
                  {skusSummary}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#666666]">Skin Types</dt>
                <dd className="m-0 text-right font-medium capitalize text-[#111111]">
                  {product.skinTypes.join(", ")}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#666666]">Delivery</dt>
                <dd className="m-0 text-right font-medium text-[#111111]">
                  Ghana &amp; International
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      {activeTab === "ingredients" && (
        <div
          id="pdp-panel-ingredients"
          role="tabpanel"
          aria-labelledby="pdp-tab-ingredients"
          className="rounded-[12px] border border-[#eeeeee] bg-white p-6 sm:p-8"
        >
          <h3 className="m-0 mb-4 text-[18px] font-semibold text-[#111111]">
            Verified Key Ingredients
          </h3>
          <div className="flex flex-wrap gap-2.5">
            {product.keyIngredients.map((ingredient) => (
              <span
                key={ingredient}
                className="rounded-[8px] border border-[#eeeeee] bg-[#f7f7f7] px-3.5 py-2 text-[14px] font-medium text-[#222222]"
              >
                {ingredient}
              </span>
            ))}
          </div>
        </div>
      )}

      {activeTab === "usage" && (
        <div
          id="pdp-panel-usage"
          role="tabpanel"
          aria-labelledby="pdp-tab-usage"
          className="rounded-[12px] border border-[#eeeeee] bg-white p-6 sm:p-8"
        >
          <h3 className="m-0 mb-4 text-[18px] font-semibold text-[#111111]">
            Recommended Application
          </h3>
          <ol className="m-0 space-y-3 pl-5 text-[15px] leading-relaxed text-[#444444]">
            {product.howToUse.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      {activeTab === "safety" && (
        <div
          id="pdp-panel-safety"
          role="tabpanel"
          aria-labelledby="pdp-tab-safety"
          className="grid gap-6 rounded-[12px] border border-[#eeeeee] bg-white p-6 sm:p-8 md:grid-cols-2"
        >
          <div className="flex items-start gap-3.5">
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fffaf2] text-[#8a651c]"
              aria-hidden="true"
            >
              <ShieldAlert className="h-4 w-4" />
            </span>
            <div className="space-y-1">
              <h3 className="m-0 text-[16px] font-semibold text-[#111111]">
                Safety &amp; Patch Test Guidance
              </h3>
              <p className="m-0 text-[14px] leading-relaxed text-[#555555]">
                {warningsText}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <span
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f9f1f5] text-[#7c184a]"
              aria-hidden="true"
            >
              <Truck className="h-4 w-4" />
            </span>
            <div className="space-y-1">
              <h3 className="m-0 text-[16px] font-semibold text-[#111111]">
                Ghana &amp; International Delivery
              </h3>
              <p className="m-0 text-[14px] leading-relaxed text-[#555555]">
                {product.delivery}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
