import { Suspense } from "react";
import { FavoriteProducts } from "@/components/store/FavoriteProducts";
import { StorefrontHeader } from "@/components/store/StorefrontHeader";
import { getPublishedProducts } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";

export default function FavoritesPage() {
  return <Suspense fallback={<div className="min-h-screen bg-[#F5F2ED]" aria-label="Chargement des favoris" />}><FavoritesContent /></Suspense>;
}

async function FavoritesContent() {
  const [locale, products] = await Promise.all([getLocale(), getPublishedProducts()]);
  const english = locale === "en";

  return (
    <main className="min-h-screen bg-[#F5F2ED] text-[#191919]">
      <StorefrontHeader locale={locale} />
      <section className="mx-auto max-w-[1600px] px-5 py-10 md:px-10 md:py-16">
        <p className="text-xs uppercase tracking-[0.22em] text-[#A34030]">CLOTHING BY ASMA · {english ? "YOUR FAVORITES" : "TES FAVORIS"}</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-6xl">{english ? "Your favorites" : "Mes favoris"}</h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-[#191919]/65">
          {english ? "Find the pieces you saved on this device." : "Retrouve ici les pièces que tu as enregistrées sur cet appareil."}
        </p>
        <FavoriteProducts products={products} locale={locale} />
      </section>
    </main>
  );
}
