import type { Metadata } from "next";
import { connection } from "next/server";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StorefrontHeader } from "@/components/store/StorefrontHeader";
import { CustomerMessageForm } from "@/components/store/CustomerMessageForm";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contacte Clothing by Asma à Tunis pour une commande, une taille ou une création personnalisée.",
};

export default function ContactPage() {
  return <ContactContent />;
}

async function ContactContent() {
  await connection();
  const locale = await getLocale();
  const english = locale === "en";

  return (
    <>
      <main className="min-h-screen bg-[#F5F2ED] text-[#191919]">
        <StorefrontHeader locale={locale} />
        <section className="mx-auto max-w-5xl px-5 py-14 md:px-10 md:py-20">
          <p className="text-xs uppercase tracking-[0.25em] text-[#A34030]">CLOTHING BY ASMA</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">{english ? "Get in touch." : "Contacte la boutique."}</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-[#191919]/70">
            {english
              ? "Questions about an order, a size, or a custom design? Contact Asma using one of the channels below."
              : "Une question sur une commande, une taille ou une création personnalisée ? Contacte Asma avec l’un des moyens ci-dessous."}
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <a href="mailto:aouadiasma687@gmail.com" className="border border-[#D8D0C4] bg-white p-6 transition hover:border-[#23352E]">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A34030]">E-mail</span>
              <span className="mt-3 block break-all text-lg font-medium">aouadiasma687@gmail.com</span>
            </a>
            <a href="tel:+21650841052" className="border border-[#D8D0C4] bg-white p-6 transition hover:border-[#23352E]">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A34030]">{english ? "Phone" : "Téléphone"}</span>
              <span className="mt-3 block text-lg font-medium">+216 50 841 052</span>
            </a>
            <a href="https://www.instagram.com/clothing.by.asma/" target="_blank" rel="noreferrer" className="border border-[#D8D0C4] bg-white p-6 transition hover:border-[#23352E]">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A34030]">Instagram</span>
              <span className="mt-3 block text-lg font-medium">@clothing.by.asma ↗</span>
            </a>
            <div className="border border-[#D8D0C4] bg-white p-6">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A34030]">{english ? "Seller" : "Vendeuse"}</span>
              <span className="mt-3 block text-lg font-medium">Asma Aouadi</span>
              <span className="mt-1 block text-sm text-[#191919]/60">{english ? "Tunis, Tunisia" : "Tunis, Tunisie"}</span>
            </div>
          </div>
          <CustomerMessageForm />
        </section>
      </main>
      <StoreFooter locale={locale} />
    </>
  );
}
