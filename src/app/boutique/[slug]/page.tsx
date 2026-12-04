import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ProductDetail } from "@/components/store/ProductDetail";
import { StorefrontHeader } from "@/components/store/StorefrontHeader";
import { getProductImageUrl, getPublishedProducts } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await connection();
  const [{ slug }, locale, products] = await Promise.all([params, getLocale(), getPublishedProducts()]);
  const product = products.find((item) => item.slug === slug);
  if (!product) return { title: "Produit introuvable" };
  const description = locale === "en"
    ? product.description_en || "A Clothing by Asma piece, made for your style."
    : product.description || "Hoodie conçu en Tunisie par Clothing by Asma.";
  return {
    title: product.name,
    description: description.slice(0, 160),
    openGraph: {
      title: `${product.name} | Clothing by Asma`,
      description: description.slice(0, 160),
      images: getProductImageUrl(product.images) ? [getProductImageUrl(product.images)!] : [],
    },
  };
}

export default function ProductPage(props: PageProps) {
  return <Suspense fallback={<div className="min-h-screen bg-[#F5F2ED]" aria-label="Chargement du produit" />}><ProductContent {...props} /></Suspense>;
}

async function ProductContent({ params }: PageProps) {
  await connection();
  const [{ slug }, locale, products] = await Promise.all([params, getLocale(), getPublishedProducts()]);
  const product = products.find((item) => item.slug === slug);
  if (!product) notFound();

  const english = locale === "en";
  return (
    <main className="min-h-screen bg-[#F5F2ED] px-5 pb-14 text-[#191919] md:px-10">
      <StorefrontHeader locale={locale} />
      <div className="mx-auto max-w-6xl pt-8">
        <Link href="/boutique" className="text-sm underline underline-offset-4">← {english ? "Back to shop" : "Retour à la boutique"}</Link>
        <ProductDetail product={product} locale={locale} />
      </div>
    </main>
  );
}
