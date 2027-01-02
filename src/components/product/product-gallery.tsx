"use client";

import { useState } from "react";
import Image from "next/image";
import { protectedPhotoSrc } from "@/lib/data/catalogue-images";

interface GallerySlide {
  src: string;
  alt: string;
  contain?: boolean;
}

export function ProductGallery({
  productName,
  image,
  badge,
}: {
  productName: string;
  image: string;
  badge?: "new" | "bestseller" | "limited";
}) {
  const slides: GallerySlide[] = [
    { src: image, alt: productName, contain: false },
    {
      src: "/brand/fynnestlady-logo.jpeg",
      alt: `${productName} — official Fynnestlady Skincare authenticity seal`,
      contain: true,
    },
  ];

  const [activeIndex, setActiveIndex] = useState(0);
  const current = slides[activeIndex] ?? slides[0];

  return (
    <div className="space-y-4 lg:sticky lg:top-28 lg:col-span-5">
      <div className="relative mx-auto aspect-square w-full max-w-[560px] overflow-hidden rounded-[12px] border border-[#eeeeee] bg-[#f3f4f6]">
        <Image
          src={protectedPhotoSrc(current.src)}
          alt={current.alt}
          fill
          priority
          quality={95}
          sizes="(max-width: 1023px) 100vw, 560px"
          className={
            current.contain
              ? "bg-white object-contain p-10"
              : "object-cover object-center transition-opacity duration-200"
          }
        />
        {badge && activeIndex === 0 && (
          <span
            className={[
              "absolute top-3.5 left-3.5 rounded-full px-3 py-1 text-[11px] font-semibold text-white",
              badge === "bestseller"
                ? "bg-[#7c184a]"
                : badge === "new"
                  ? "bg-[#8a651c]"
                  : "bg-[#111111]",
            ].join(" ")}
          >
            {badge === "bestseller"
              ? "Bestseller"
              : badge === "new"
                ? "New"
                : "Limited"}
          </span>
        )}
      </div>

      {/* Interactive Thumbnail Strip matching Oraimo PDP */}
      <div
        className="mx-auto flex max-w-[560px] items-center gap-3"
        role="group"
        aria-label="Product gallery thumbnails"
      >
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={slide.src}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View image ${idx + 1} of ${slides.length}`}
              aria-pressed={isActive}
              className={[
                "relative h-20 w-20 overflow-hidden rounded-[8px] transition-all",
                slide.contain ? "bg-white p-2" : "bg-[#f3f4f6]",
                isActive
                  ? "border-2 border-[#111111] shadow-xs"
                  : "border border-[#eeeeee] opacity-75 hover:opacity-100",
              ].join(" ")}
            >
              <Image
                src={protectedPhotoSrc(slide.src)}
                alt={slide.alt}
                fill
                sizes="80px"
                className={
                  slide.contain
                    ? "object-contain p-1.5"
                    : "object-cover object-center"
                }
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
