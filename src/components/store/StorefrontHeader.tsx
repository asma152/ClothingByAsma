"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import { useCart } from "@/components/store/CartProvider";
import { useFavorites } from "@/components/store/FavoritesProvider";

export function StorefrontHeader({ locale }: { locale: Locale }) {
  const router = useRouter();
  const { itemCount } = useCart();
  const { count: favoriteCount } = useFavorites();
  const [switching, setSwitching] = useState(false);

  async function switchLocale() {
    if (switching) return;
    setSwitching(true);
    const next = locale === "fr" ? "en" : "fr";
    try {
      const response = await fetch("/api/locale", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: next }),
      });
      if (response.ok) {
        document.documentElement.lang = next === "en" ? "en" : "fr-TN";
        router.refresh();
      }
    } finally {
      setSwitching(false);
    }
  }

  const navigationLabel = locale === "fr" ? "Navigation principale" : "Main navigation";

  return (
    <header className="sticky top-0 z-30 border-b border-[#191919]/10 bg-[#F5F2ED]/95 backdrop-blur-xl">
      <div className="mx-auto max-w-[1600px] px-3 py-2.5 sm:px-6 sm:py-3 lg:px-12">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-3">
          <Link href="/" aria-label="Clothing by Asma — accueil" className="brand-wordmark group w-fit">
            <span aria-hidden="true" className="brand-wordmark__seal relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#A34030]/70 text-[#23352E] sm:h-11 sm:w-11">
              <span className="font-serif text-2xl leading-none">A</span>
              <span className="absolute bottom-0 bg-[#F5F2ED] px-1 text-[8px] font-semibold tracking-[0.12em] text-[#A34030]">CBA</span>
            </span>
            <span className="min-w-0 leading-none">
              <span className="brand-wordmark__line block text-[9px] font-semibold uppercase tracking-[0.2em] sm:text-[10px]">CLOTHING</span>
              <span className="brand-wordmark__line mt-1 block whitespace-nowrap font-serif text-[16px] tracking-[-0.035em] sm:text-xl">BY ASMA<span className="brand-wordmark__dot ml-0.5 text-[#A34030]">.</span></span>
            </span>
          </Link>

          <nav aria-label={navigationLabel} className="hidden items-center justify-center gap-5 text-xs font-semibold uppercase tracking-[0.12em] md:flex lg:gap-8 lg:tracking-[0.14em]">
            <Link href="/boutique" className="transition hover:text-[#A34030]">{locale === "fr" ? "Boutique" : "Shop"}</Link>
            <Link href="/personnaliser" className="transition hover:text-[#A34030]">{locale === "fr" ? "Sur mesure" : "Custom"}</Link>
          </nav>

          <div className="flex items-center justify-end gap-1.5 sm:gap-3 md:gap-2 lg:gap-3">
            <Link
              href="/favoris"
              aria-label={locale === "fr" ? `Favoris${favoriteCount > 0 ? `, ${favoriteCount} articles` : ""}` : `Favorites${favoriteCount > 0 ? `, ${favoriteCount} items` : ""}`}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#191919]/20 transition hover:border-[#A34030] hover:text-[#A34030] sm:h-10 sm:w-10 md:w-auto md:gap-2 md:px-2 lg:px-3"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill={favoriteCount > 0 ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5"><path d="M20.8 8.7c0 5-8.8 11-8.8 11s-8.8-6-8.8-11A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 8.8 2.7Z" /></svg>
              <span className="hidden text-xs font-medium lg:inline">{locale === "fr" ? "Favoris" : "Favorites"}</span>
              <span aria-live="polite" className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#A34030] px-1 text-[11px] font-semibold text-white">{favoriteCount}</span>
            </Link>
            <Link
              href="/panier"
              aria-label={locale === "fr" ? `Panier${itemCount > 0 ? `, ${itemCount} articles` : ""}` : `Cart${itemCount > 0 ? `, ${itemCount} items` : ""}`}
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#191919]/20 transition hover:border-[#23352E] hover:bg-[#23352E] hover:text-white sm:h-10 sm:w-10"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 8h14l1 12H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></svg>
              {itemCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#23352E] px-1 text-[11px] font-semibold text-white">{itemCount}</span>}
            </Link>
            <button
              type="button"
              disabled={switching}
              onClick={switchLocale}
              className="flex h-9 min-w-9 items-center justify-center rounded-full border border-[#191919]/20 text-xs font-semibold tracking-[0.1em] transition hover:border-[#23352E] disabled:opacity-50 sm:h-10 sm:min-w-10"
              aria-label={locale === "fr" ? "Switch to English" : "Passer en français"}
            >
              {locale === "fr" ? "EN" : "FR"}
            </button>
          </div>
        </div>

        <nav aria-label={navigationLabel} className="mt-2 flex items-center justify-center gap-10 border-t border-[#191919]/10 pt-2 text-xs font-semibold uppercase tracking-[0.13em] md:hidden">
          <Link href="/boutique" className="transition hover:text-[#A34030]">{locale === "fr" ? "Boutique" : "Shop"}</Link>
          <Link href="/personnaliser" className="transition hover:text-[#A34030]">{locale === "fr" ? "Sur mesure" : "Custom"}</Link>
        </nav>
      </div>
    </header>
  );
}
