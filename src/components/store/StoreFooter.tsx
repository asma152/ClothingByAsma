import Link from "next/link";
import type { Locale } from "@/lib/locale";

export function StoreFooter({ locale }: { locale: Locale }) {
  const english = locale === "en";
  return (
    <footer className="bg-[#F5F2ED] px-5 pb-8 pt-8 text-[#191919] md:px-10 lg:px-16">
      <div className="mx-auto grid max-w-[1600px] gap-8 border-t border-[#191919]/15 pt-7 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-serif text-2xl tracking-tight">CLOTHING BY ASMA<span className="text-[#A34030]">.</span></p>
          <p className="mt-2 text-sm text-[#191919]/65">{english ? "Made in Tunisia · wear it your way." : "Créé en Tunisie · à porter à ta façon."}</p>
          <p className="mt-4 text-sm text-[#191919]/65">Asma Aouadi · {english ? "Tunis, Tunisia" : "Tunis, Tunisie"}</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em]">{english ? "Explore" : "Découvrir"}</h2>
          <div className="mt-4 flex flex-col items-start gap-3 text-sm text-[#191919]/70">
            <Link href="/boutique" className="hover:text-[#A34030]">{english ? "Shop" : "Boutique"}</Link>
            <Link href="/personnaliser" className="hover:text-[#A34030]">{english ? "Custom orders" : "Personnalisation"}</Link>
          </div>
        </div>
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em]">{english ? "Customer care" : "Service client"}</h2>
          <div className="mt-4 flex flex-col items-start gap-3 text-sm text-[#191919]/70">
            <Link href="/contact" className="hover:text-[#A34030]">{english ? "Contact" : "Nous contacter"}</Link>
            <Link href="/livraison-retours" className="hover:text-[#A34030]">{english ? "Delivery & returns" : "Livraison & retours"}</Link>
            <a href="mailto:aouadiasma687@gmail.com" className="hover:text-[#A34030]">aouadiasma687@gmail.com</a>
            <a href="tel:+21650841052" className="hover:text-[#A34030]">+216 50 841 052</a>
            <a href="https://www.instagram.com/clothing.by.asma/" target="_blank" rel="noreferrer" className="hover:text-[#A34030]">Instagram</a>
          </div>
        </div>
        <div className="flex flex-col justify-between">
          <p className="max-w-xs text-sm leading-7 text-[#191919]/65">
            {english ? "Small drops, Tunisian roots, and pieces made to feel like you." : "Petites séries, racines tunisiennes et pièces faites pour te ressembler."}
          </p>
          <p className="mt-6 text-xs text-[#191919]/45">© {new Date().getFullYear()} Clothing by Asma · Tunisia · DT</p>
        </div>
      </div>
    </footer>
  );
}
