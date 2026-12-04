import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ProductColorGroups } from "@/components/store/ProductColorGroups";
import { ProductSearch } from "@/components/store/ProductSearch";
import { StoreProductCard } from "@/components/store/StoreProductCard";
import { StorefrontHeader } from "@/components/store/StorefrontHeader";
import { getPublishedCollections, getPublishedProducts } from "@/lib/catalog";
import type { CatalogProduct } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";
import type { Locale } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Boutique",
  description: "Découvre les hoodies et pièces disponibles chez Clothing by Asma.",
};

type Props = { searchParams: Promise<{ collection?: string; q?: string }> };

function ProductRow({ title, products, locale, groupByColor }: { title: string; products: CatalogProduct[]; locale: Locale; groupByColor: boolean }) {
  if (!products.length) return null;

  return (
    <section>
      <h2 className="mb-4 font-serif text-2xl sm:mb-5 sm:text-3xl">{title}</h2>
      {groupByColor
        ? <ProductColorGroups products={products} locale={locale} />
        : <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
          {products.map((product, index) => <StoreProductCard key={product.id} product={product} locale={locale} index={index} />)}
        </div>}
    </section>
  );
}

export default function BoutiquePage(props: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F2ED]" aria-label="Chargement de la boutique" />}>
      <BoutiqueContent {...props} />
    </Suspense>
  );
}

async function BoutiqueContent({ searchParams }: Props) {
  await connection();
  const [{ collection: collectionSlug, q: query }, locale, products, collections] = await Promise.all([
    searchParams,
    getLocale(),
    getPublishedProducts(),
    getPublishedCollections(),
  ]);
  const english = locale === "en";
  const selectedCollection = collections.find((collection) => collection.slug === collectionSlug);
  const search = query?.trim().slice(0, 100) ?? "";
  const visibleProducts = products.filter((product) => {
    const matchesCollection = !selectedCollection || product.collection_id === selectedCollection.id;
    const haystack = `${product.name} ${product.description ?? ""} ${product.description_en ?? ""}`.toLocaleLowerCase();
    return matchesCollection && (!search || haystack.includes(search.toLocaleLowerCase()));
  });
  const blankProducts = visibleProducts.filter((product) => product.is_customizable);
  const printedProducts = visibleProducts.filter((product) => !product.is_customizable);
  const collectionName = selectedCollection
    ? english
      ? selectedCollection.name_en?.trim() || selectedCollection.slug.replaceAll("-", " ")
      : selectedCollection.name
    : english ? "The collection" : "La collection";

  return (
    <main className="min-h-screen bg-[#F5F2ED] text-[#191919]">
      <StorefrontHeader locale={locale} />
      <section className="border-b border-[#191919]/10 bg-[#ebe7df]">
        <div className="mx-auto grid max-w-[1600px] gap-6 px-4 py-9 sm:px-6 sm:py-12 md:grid-cols-[minmax(0,1fr)_minmax(260px,0.55fr)] md:items-end md:px-10 lg:px-16">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#A34030]">
              CLOTHING BY ASMA · {english ? "MADE IN TUNISIA" : "FAIT EN TUNISIE"}
            </p>
            <h1 className="mt-3 break-words font-serif text-4xl leading-[1.02] tracking-[-0.05em] sm:mt-4 sm:text-6xl">{collectionName}</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#191919]/70 sm:mt-4 sm:text-base sm:leading-7">
              {english
                ? "Small drops, local roots and pieces made to feel like you."
                : "Petites séries, racines tunisiennes et pièces pensées pour ton style."}
            </p>
          </div>
          <ProductSearch value={search} english={english} />
        </div>
      </section>

      <section className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6 md:px-10 md:py-12 lg:px-16">
        <nav className="mb-7 flex flex-wrap items-center gap-2" aria-label={english ? "Collections" : "Collections"}>
          <Link href="/boutique" className={`rounded-full border px-3 py-2 text-xs transition sm:px-4 sm:text-sm ${!selectedCollection ? "border-[#23352E] bg-[#23352E] text-white" : "border-[#191919]/20 hover:border-[#23352E]"}`}>
            {english ? "All pieces" : "Toutes les pièces"}
          </Link>
          {collections.map((collection) => (
            <Link
              key={collection.id}
              href={`/boutique?collection=${encodeURIComponent(collection.slug)}`}
              className={`rounded-full border px-3 py-2 text-xs transition sm:px-4 sm:text-sm ${selectedCollection?.id === collection.id ? "border-[#23352E] bg-[#23352E] text-white" : "border-[#191919]/20 hover:border-[#23352E]"}`}
            >
              {english ? collection.name_en?.trim() || collection.slug.replaceAll("-", " ") : collection.name}
            </Link>
          ))}
          <span className="ml-auto text-xs text-[#191919]/55 sm:text-sm">
            {visibleProducts.length} {english ? "pieces" : "pièces"}
          </span>
        </nav>

        {visibleProducts.length ? (
          <div className="space-y-10 sm:space-y-12">
            <ProductRow title={english ? "Blank hoodies" : "Hoodies vierges"} products={blankProducts} locale={locale} groupByColor={false} />
            <ProductRow title={english ? "Printed designs" : "Modèles imprimés"} products={printedProducts} locale={locale} groupByColor />
          </div>
        ) : (
          <div className="border border-[#D8D0C4] bg-white px-5 py-12 text-center sm:px-6 sm:py-20">
            <p className="text-xs uppercase tracking-[0.18em] text-[#A34030]">{english ? "No matches" : "Aucun résultat"}</p>
            <h2 className="mt-3 font-serif text-2xl sm:text-3xl">{english ? "Try another search." : "Essaie une autre recherche."}</h2>
            <p className="mt-3 text-sm text-[#191919]/65 sm:text-base">
              {english ? "You may find another favorite in the collection." : "Tu trouveras peut-être une autre pièce qui te plaît."}
            </p>
            <Link href="/boutique" className="mt-6 inline-flex min-h-12 items-center bg-[#23352E] px-6 text-sm text-white transition hover:bg-[#A34030]">
              {english ? "See all pieces" : "Voir toutes les pièces"}
            </Link>
          </div>
        )}
      </section>

      <div className="border-t border-[#191919]/10 px-5 py-7 text-center text-sm text-[#191919]/60">
        {english ? "Tunisian roots · made to feel like you" : "Des racines tunisiennes · un style à ta façon"}
      </div>
    </main>
  );
}
