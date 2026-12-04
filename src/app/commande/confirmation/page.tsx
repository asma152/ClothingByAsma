import Link from "next/link";
import { Suspense } from "react";
import { StorePageNavigation } from "@/components/store/StorePageNavigation";
import { getLocale } from "@/lib/locale";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";

type Props = { searchParams: Promise<{ reference?: string; total?: string; method?: string }> };

export default function OrderConfirmationPage(props: Props) {
  return <Suspense fallback={<div className="min-h-screen bg-[#F5F2ED]" aria-label="Chargement de la confirmation" />}><ConfirmationContent {...props} /></Suspense>;
}

async function ConfirmationContent({ searchParams }: Props) {
  const [{ reference, total, method }, locale] = await Promise.all([searchParams, getLocale()]);
  const english = locale === "en";
  const safeReference = reference && /^[0-9a-f-]{36}$/i.test(reference) ? reference : null;
  let onlineStatus: string | null = null;
  let onlineTotal: number | null = null;
  if (method === "konnect" && safeReference) {
    try {
      const admin = createSupabaseAdminClient();
      const { data } = await admin.from("orders").select("payment_status, total_tnd").eq("public_reference", safeReference).maybeSingle();
      onlineStatus = data?.payment_status ?? null;
      onlineTotal = data ? Number(data.total_tnd) : null;
    } catch {
      onlineStatus = null;
    }
  }
  const safeTotal = onlineTotal !== null && Number.isFinite(onlineTotal)
    ? onlineTotal.toFixed(3)
    : total && /^\d+(\.\d{1,3})?$/.test(total) ? Number(total).toFixed(3) : null;
  const message = method === "konnect"
    ? onlineStatus === "paid"
      ? (english ? "Your online payment is confirmed. We’ll prepare your order." : "Ton paiement en ligne est confirmé. Nous allons préparer ta commande.")
      : onlineStatus === "failed"
        ? (english ? "The payment was not confirmed. Please contact the shop before placing the order again." : "Le paiement n’a pas été confirmé. Contacte la boutique avant de repasser commande.")
        : (english ? "Your order is saved. Payment confirmation is still being checked; refresh this page in a moment." : "Ta commande est enregistrée. La confirmation du paiement est en cours ; actualise cette page dans un instant.")
    : (english ? "We received your cash-on-delivery order. We’ll contact you to confirm delivery." : "On a bien reçu ta commande avec paiement à la livraison. Nous te contacterons pour confirmer la livraison.");
  return (
    <main className="min-h-screen bg-[#F5F2ED] px-5 text-[#191919]">
      <StorePageNavigation locale={locale} />
      <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center">
      <section className="w-full max-w-xl border border-[#D8D0C4] bg-white p-7 text-center md:p-10">
        <p className="text-xs uppercase tracking-[0.25em]">CLOTHING BY ASMA</p>
        <h1 className="mt-5 text-3xl font-semibold">{english ? "Thank you for your order." : "Merci pour ta commande."}</h1>
        <p className="mt-4 text-sm leading-6 text-[#191919]/70">{message}</p>
        {safeReference && <p className="mt-6 break-all border-y border-[#D8D0C4] py-4 text-xs">{english ? "Reference:" : "Référence :"} {safeReference}</p>}
        {safeTotal && <p className="mt-4 text-lg font-semibold">{english ? "Total:" : "Total :"} {safeTotal} DT</p>}
        <Link href="/boutique" className="mt-7 inline-block bg-[#191919] px-6 py-4 text-xs font-semibold uppercase tracking-[0.12em] text-white">{english ? "Back to shop" : "Retour à la boutique"}</Link>
      </section>
      </div>
    </main>
  );
}
