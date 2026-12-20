"use client";

import Link from "next/link";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="bg-white py-20 sm:py-28">
      <div className="container-page flex flex-col items-center space-y-6 text-center">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full border border-[#eeeeee] bg-white p-2 shadow-xs">
          <Logo width={68} height={68} />
        </div>
        <div className="max-w-[34rem] space-y-2.5">
          <p className="m-0 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#7c184a]">
            Temporary Service Interruption
          </p>
          <h1 className="m-0 text-[28px] font-semibold tracking-[-0.02em] text-[#111111] sm:text-[34px]">
            We hit a brief snag loading this page
          </h1>
          <p className="m-0 text-[15px] leading-relaxed text-[#666666]">
            Please try again in a moment, or continue browsing our verified
            Fynnestlady skincare collection.
          </p>
          {error.digest ? (
            <p className="m-0 pt-1 text-[12px] text-[#888888]">
              Reference: {error.digest}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-[14px] font-medium text-white transition-colors hover:bg-[#7c184a]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Try Again</span>
          </button>
          <Link
            href="/shop"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#111111] bg-white px-6 text-[14px] font-medium text-[#111111] no-underline transition-colors hover:bg-[#f5f5f5]"
          >
            <span>Explore the Shop</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
