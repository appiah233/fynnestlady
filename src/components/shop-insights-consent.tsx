"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "@/components/cart-provider";
import { classifySource, type InsightChannel, type ShopSignal } from "@/lib/shop-insights";

const KEY = "fynnestlady-optional-analytics-v1";
const WITHDRAW = "fynnestlady-analytics-withdrawal-v1";
function hasPrivacySignal() {
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

const TTL_MS = 7 * 24 * 60 * 60 * 1000;
type Choice = { id: string; since: number; source: InsightChannel } | "off" | null;

function send(signal: ShopSignal, keepalive = false) {
  return fetch("/api/shop-insights", {
    method: "POST", headers: { "Content-Type": "application/json" }, credentials: "omit",
    body: JSON.stringify(signal), keepalive,
  });
}

function flushWithdrawal() {
  try {
    const id = localStorage.getItem(WITHDRAW);
    if (!id) return;
    void send({ kind: "forget", id }, true).then((res) => {
      if (res.ok && localStorage.getItem(WITHDRAW) === id) localStorage.removeItem(WITHDRAW);
    }).catch(() => {});
  } catch { /* Storage unavailable: analytics stays off. */ }
}

export function ShopInsightsConsent() {
  const path = usePathname();
  const visitorPage = path === "/" || /^\/(shop|product|products|cart|about|contact)(\/|$)/.test(path);
  const { itemCount, hydrated } = useCart();
  const [choice, setChoice] = useState<Choice>(null);
  const [shown, setShown] = useState(false);
  const seq = useRef(0);
  const lastDispatch = useRef<{ token: string; observedAt: number } | null>(null);
  const enabled = process.env.NEXT_PUBLIC_SHOP_INSIGHTS_ENABLED === "true";

  useEffect(() => {
    if (!enabled || !visitorPage) return;
    const synchronize = () => {
      try {
        const raw = localStorage.getItem(KEY);
        const saved = raw ? JSON.parse(raw) as Choice : null;
        if (hasPrivacySignal()) {
          if (saved && saved !== "off") localStorage.setItem(WITHDRAW, saved.id);
          localStorage.setItem(KEY, JSON.stringify("off"));
          setChoice("off");
          flushWithdrawal();
          return;
        }
        setChoice(saved && saved !== "off" && (!saved.id || Date.now() - saved.since >= TTL_MS) ? null : saved);
      } catch { setChoice("off"); }
    };
    synchronize();
    flushWithdrawal();
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) synchronize(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [enabled, visitorPage]);

  useEffect(() => {
    if (!enabled || !visitorPage || hasPrivacySignal() || !choice || choice === "off" || !hydrated || Date.now() - choice.since >= TTL_MS) return;
    const token = choice.id + "|" + path + "|" + (itemCount > 0);
    if (lastDispatch.current?.token === token) return;
    const timer = setTimeout(() => {
      try {
        if (JSON.parse(localStorage.getItem(KEY) ?? "null")?.id !== choice.id) return;
      } catch { return; }
      const observedAt = Math.max(Date.now(), seq.current + 1);
      seq.current = observedAt;
      // Deduplicate dispatched states, not response order: a pending empty
      // snapshot must not hide a newly refilled cart.
      lastDispatch.current = { token, observedAt };
      const allowRetry = () => {
        if (lastDispatch.current?.observedAt === observedAt) lastDispatch.current = null;
      };
      void send({ kind: "record", id: choice.id, source: choice.source, hasCart: itemCount > 0, observedAt })
        .then((response) => { if (!response.ok) allowRetry(); }).catch(allowRetry);
    }, 300);
    return () => clearTimeout(timer);
  }, [choice, enabled, hydrated, itemCount, path, visitorPage]);

  if (!enabled || !visitorPage) return null;
  function choose(allow: boolean) {
    try {
      if (allow && hasPrivacySignal()) return;
      const stored = JSON.parse(localStorage.getItem(KEY) ?? "null") as Choice;
      if (!allow && stored && stored !== "off") localStorage.setItem(WITHDRAW, stored.id);
      const next: Choice = !allow ? "off"
        : stored && stored !== "off" && Date.now() - stored.since < TTL_MS ? stored
        : { id: crypto.randomUUID(), since: Date.now(), source: classifySource(document.referrer, window.location.hostname) };
      localStorage.setItem(KEY, JSON.stringify(next));
      setChoice(next);
      setShown(false);
      flushWithdrawal();
    } catch { setChoice("off"); setShown(false); }
  }
  return (
    <div className="container-page border-t border-hairline py-3 text-sm">
      <button type="button" onClick={() => setShown((v) => !v)} aria-expanded={shown} className="inline-flex min-h-[44px] items-center underline-offset-4 hover:underline focus-visible:outline">
        Analytics preferences
      </button>
      {shown && (
        <div className="max-w-xl space-y-3 pb-3">
          <p>Optional analytics helps us count visits and non-empty carts. It stores a random browser identifier, an approximate country when available, and a broad referral category. It does not record your identity, IP address, viewed pages, or cart contents. You can opt out at any time. If enabled, the choice expires after seven days.</p>
          <div className="flex flex-wrap gap-x-5">
            {!hasPrivacySignal() && <button type="button" onClick={() => choose(true)} className="min-h-[44px] font-semibold underline">Allow analytics</button>}
            <button type="button" onClick={() => choose(false)} className="min-h-[44px] font-semibold underline">{choice && choice !== "off" ? "Turn analytics off" : "Keep analytics off"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
