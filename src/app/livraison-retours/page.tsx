import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StorefrontHeader } from "@/components/store/StorefrontHeader";
import { getLocale } from "@/lib/locale";
import { getSiteSettings } from "@/lib/store-data";

export const metadata: Metadata = {
  title: "Livraison & retours",
  description: "Frais de livraison, échanges et retours Clothing by Asma.",
};

export default function DeliveryReturnsPage() {
  return <DeliveryReturnsContent />;
}

async function DeliveryReturnsContent() {
  await connection();
  const [locale, settings] = await Promise.all([getLocale(), getSiteSettings()]);
  const english = locale === "en";
  const fee = Number(settings.delivery_fee_tnd).toFixed(3);

  return (
    <>
      <main className="min-h-screen bg-[#F5F2ED] text-[#191919]">
        <StorefrontHeader locale={locale} />
        <section className="mx-auto max-w-5xl px-5 py-14 md:px-10 md:py-20">
          <p className="text-xs uppercase tracking-[0.25em] text-[#A34030]">CLOTHING BY ASMA</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">{english ? "Delivery & returns" : "Livraison & retours"}</h1>

          <div className="mt-10 space-y-8">
            <section className="border border-[#D8D0C4] bg-white p-6 sm:p-8">
              <h2 className="text-xl font-semibold">{english ? "Delivery charges" : "Frais de livraison"}</h2>
              <p className="mt-3 leading-7 text-[#191919]/70">
                {settings.delivery_fee_confirmed
                  ? (english
                    ? "The delivery charge currently set by the shop is " + fee + " TND. The final order total is shown before you confirm."
                    : "Les frais de livraison actuellement fixés par la boutique sont de " + fee + " DT. Le total final apparaît avant la confirmation de la commande.")
                  : (english
                    ? "The shop has not yet confirmed its delivery charge. Contact us to confirm the delivery area and fee before ordering."
                    : "La boutique n’a pas encore confirmé ses frais de livraison. Contacte-nous pour connaître la zone desservie et le montant avant de commander.")}
              </p>
              <p className="mt-3 leading-7 text-[#191919]/70">
                {english
                  ? "Delivery areas and estimated delivery times are confirmed with the shop before the order is accepted."
                  : "La zone de livraison et le délai estimé sont à confirmer avec la boutique avant l’acceptation de la commande."}
              </p>
            </section>

            <section className="border border-[#D8D0C4] bg-white p-6 sm:p-8">
              <h2 className="text-xl font-semibold">{english ? "Exchanges and returns" : "Échanges et retours"}</h2>
              <ul className="mt-4 list-disc space-y-3 pl-5 leading-7 text-[#191919]/70">
                <li>{english ? "For an exchange or return under the shop process, contact us within 3 days of receiving the item." : "Pour échanger ou retourner un article selon la procédure de la boutique, contacte-nous dans les 3 jours après réception."}</li>
                <li>{english ? "Items must be unworn and returned with their packaging. The customer pays return shipping; size exchanges follow the same terms." : "L’article doit être non porté et retourné avec son emballage. Le client paie les frais de retour; un échange de taille suit les mêmes conditions."}</li>
                <li>{english ? "The shop also accepts returns of personalized items under these conditions." : "La boutique accepte également le retour des articles personnalisés selon ces conditions."}</li>
                <li>{english ? "The shop’s 3-day process does not limit any applicable statutory withdrawal or remedy. Tunisian electronic-commerce law provides a 10-working-day withdrawal period for goods from receipt, subject to legal exceptions." : "La procédure commerciale de 3 jours ne limite pas les droits légaux applicables. La loi tunisienne sur le commerce électronique prévoit un délai de rétractation de 10 jours ouvrables pour les marchandises à compter de leur réception, sous réserve des exceptions prévues par la loi."}</li>
              </ul>
              <p className="mt-5 text-sm leading-6 text-[#191919]/60">
                {english ? "To request an exchange or return, contact the shop and include your order reference." : "Pour demander un échange ou un retour, contacte la boutique en indiquant ta référence de commande."}
              </p>
              <Link href="/contact" className="mt-5 inline-flex min-h-12 items-center bg-[#23352E] px-5 text-sm font-semibold text-white transition hover:bg-[#A34030]">
                {english ? "Contact the shop" : "Contacter la boutique"}
              </Link>
            </section>
          </div>
        </section>
      </main>
      <StoreFooter locale={locale} />
    </>
  );
}