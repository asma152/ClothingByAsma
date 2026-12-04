import { Suspense } from "react";
import { StorefrontHeader } from "@/components/store/StorefrontHeader";
import { CartView } from "@/components/store/CartView";
import { getLocale } from "@/lib/locale";

export default function CartPage() {
  return <Suspense fallback={<div className="min-h-screen bg-[#F5F2ED]" aria-label="Chargement du panier" />}><CartContent /></Suspense>;
}

async function CartContent() {
  const locale = await getLocale();
  return (
    <main className="min-h-screen bg-[#F5F2ED] text-[#191919]">
      <StorefrontHeader locale={locale} />
      <section className="mx-auto max-w-6xl px-5 py-10 md:px-10">
        <p className="text-xs uppercase tracking-[0.25em]">CLOTHING BY ASMA</p>
        <h1 className="mt-3 text-4xl font-semibold">{locale === "fr" ? "Ton panier" : "Your cart"}</h1>
        <CartView locale={locale} />
      </section>
    </main>
  );
}
