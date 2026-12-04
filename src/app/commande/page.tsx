import { Suspense } from "react";
import { connection } from "next/server";
import { StorefrontHeader } from "@/components/store/StorefrontHeader";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { getLocale } from "@/lib/locale";
import { getSiteSettings } from "@/lib/store-data";
import { isKonnectConfigured } from "@/lib/konnect";

export default function CheckoutPage() {
  return <Suspense fallback={<div className="min-h-screen bg-[#F5F2ED]" aria-label="Chargement de la commande" />}><CheckoutContent /></Suspense>;
}

async function CheckoutContent() {
  await connection();
  const [locale, settings] = await Promise.all([getLocale(), getSiteSettings()]);
  return (
    <main className="min-h-screen bg-[#F5F2ED] text-[#191919]">
      <StorefrontHeader locale={locale} />
      <section className="mx-auto max-w-6xl px-5 py-10 md:px-10">
        <p className="text-xs uppercase tracking-[0.25em]">CLOTHING BY ASMA</p>
        <h1 className="mt-3 text-4xl font-semibold">{locale === "fr" ? "Finaliser la commande" : "Checkout"}</h1>
        <CheckoutForm locale={locale} deliveryFee={Number(settings.delivery_fee_tnd)} deliveryFeeConfirmed={settings.delivery_fee_confirmed} onlinePaymentEnabled={isKonnectConfigured()} />
      </section>
    </main>
  );
}
