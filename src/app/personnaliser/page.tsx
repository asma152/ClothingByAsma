import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CustomizationBuilder } from "@/components/store/CustomizationBuilder";
import { StorefrontHeader } from "@/components/store/StorefrontHeader";
import { getPublishedProducts } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Personnalise ta pièce",
  description: "Configure un aperçu 2D de ta pièce et demande un devis personnalisé.",
};

type Props = { searchParams: Promise<{ product?: string }> };

export default function CustomizePage(props: Props) {
  return <Suspense fallback={<div className="min-h-screen bg-[#F5F2ED]" aria-label="Chargement du configurateur" />}><CustomizeContent {...props} /></Suspense>;
}

async function CustomizeContent({ searchParams }: Props) {
  await connection();
  const [locale, query, catalog] = await Promise.all([getLocale(), searchParams, getPublishedProducts()]);
  const english = locale === "en";
  const blankHoodies = catalog.filter((product) => product.is_customizable);
  return (
    <main className="min-h-screen bg-[#F5F2ED] text-[#191919]">
      <StorefrontHeader locale={locale} />
      <section className="mx-auto max-w-6xl px-5 py-10 md:px-10">
        <Link href="/" className="text-sm underline underline-offset-4">← {english ? "Home" : "Accueil"}</Link>
        <p className="mt-9 text-xs uppercase tracking-[0.25em]">CLOTHING BY ASMA</p>
        <h1 className="mt-3 text-4xl font-semibold md:text-5xl">{english ? "Make it yours." : "Fais-en ta pièce."}</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-[#191919]/70">{english ? "Choose a blank hoodie from the atelier, preview its color and size, then send your reference. We confirm every custom quote before production." : "Choisis un hoodie vierge de l’atelier, vérifie son coloris et sa taille, puis envoie ton inspiration. Le devis est confirmé avec toi avant fabrication."}</p>
        <CustomizationBuilder locale={locale} products={blankHoodies} initialProduct={query.product} />
      </section>
    </main>
  );
}
