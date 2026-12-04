"use client";

import Link from "next/link";
import type { CatalogProduct } from "@/lib/catalog";
import type { Locale } from "@/lib/locale";
import { StoreProductCard } from "@/components/store/StoreProductCard";
import { useFavorites } from "@/components/store/FavoritesProvider";

export function FavoriteProducts({ products, locale }: { products: CatalogProduct[]; locale: Locale }) {
  const { ids, ready } = useFavorites();
  const english = locale === "en";

  if (!ready) return <p className="mt-8 text-base text-[#191919]/60">{english ? "Loading your favorites…" : "Chargement de tes favoris…"}</p>;

  const favoriteProducts = ids
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is CatalogProduct => Boolean(product));

  if (!favoriteProducts.length) {
    return (
      <div className="mt-8 border border-[#D8D0C4] bg-white p-8">
        <p className="text-lg">{english ? "Your favorites list is empty." : "Ta liste de favoris est vide."}</p>
        <p className="mt-2 text-base text-[#191919]/65">
          {english ? "Save the pieces you like and find them here." : "Ajoute les pièces qui te plaisent et retrouve-les ici."}
        </p>
        <Link href="/boutique" className="mt-6 inline-flex min-h-12 items-center bg-[#23352E] px-5 text-sm font-semibold uppercase tracking-wide text-white">
          {english ? "Discover the collection" : "Découvrir la boutique"} ↗
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="mt-6 text-sm text-[#191919]/60">
        {favoriteProducts.length} {english
          ? (favoriteProducts.length === 1 ? "item saved on this device" : "items saved on this device")
          : (favoriteProducts.length === 1 ? "article enregistré sur cet appareil" : "articles enregistrés sur cet appareil")}
      </p>
      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 lg:grid-cols-4">
        {favoriteProducts.map((product, index) => <StoreProductCard key={product.id} product={product} locale={locale} index={index} />)}
      </div>
    </>
  );
}
