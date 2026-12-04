"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locale";

export function StorePageNavigation({ locale }: { locale: Locale }) {
  const router = useRouter();
  const english = locale === "en";

  function goBack() {
    if (window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  }

  return (
    <nav aria-label={english ? "Page navigation" : "Navigation de la page"} className="mx-auto flex max-w-[1600px] items-center justify-between border-t border-[#191919]/10 px-4 py-2.5 text-xs sm:px-6 lg:px-12">
      <button type="button" onClick={goBack} className="inline-flex min-h-9 items-center gap-2 text-[#191919]/65 transition hover:text-[#A34030]">
        <span aria-hidden="true">←</span>{english ? "Previous page" : "Page précédente"}
      </button>
      <Link href="/" className="inline-flex min-h-9 items-center gap-2 font-medium text-[#191919]/75 transition hover:text-[#A34030]">
        <span aria-hidden="true">⌂</span>{english ? "Home" : "Accueil"}
      </Link>
    </nav>
  );
}
