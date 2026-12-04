import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ProductColorGroups } from "@/components/store/ProductColorGroups";
import { StoreFooter } from "@/components/store/StoreFooter";
import { StoreImage } from "@/components/store/StoreImage";
import { StoreProductCard } from "@/components/store/StoreProductCard";
import { StorefrontHeader } from "@/components/store/StorefrontHeader";
import { getProductImageUrl, getPublishedCollections, getPublishedProducts } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";
import { getSiteSettings } from "@/lib/store-data";

const fallbackCategories = [
  { slug: "hoodies", name: "Hoodies", name_en: "Hoodies", note: "Confort à la tunisienne", note_en: "Tunisian comfort", number: "01" },
  { slug: "t-shirts", name: "T-shirts", name_en: "T-shirts", note: "Pour le quotidien", note_en: "For every day", number: "02" },
  { slug: "custom", name: "Sur mesure", name_en: "Made personal", note: "Ton idée, ta création", note_en: "Your idea, your way", number: "03" },
];

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F2ED]" aria-label="Chargement de la boutique" />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  await connection();
  const [locale, products, collections, settings] = await Promise.all([
    getLocale(),
    getPublishedProducts(),
    getPublishedCollections(),
    getSiteSettings(),
  ]);
  const english = locale === "en";
  const categories = collections.length ? collections : fallbackCategories;
  const signedProducts = products.filter((product) => !product.is_customizable);
  const blankProducts = products.filter((product) => product.is_customizable);
  const campaignImage = "/images/asma-hero.png";
  const storyImage = products.slice(1).map((product) => getProductImageUrl(product.images)).find(Boolean) ?? null;
  const announcement = english ? settings.announcement_en : settings.announcement;
  const eyebrow = english ? settings.hero_eyebrow_en : settings.hero_eyebrow;
  const title = (english ? settings.hero_title_en : settings.hero_title).trim() || "YOUR STYLE. YOUR RULES.";
  const titleLines = /^YOUR STYLE\.\s*YOUR RULES\.?$/i.test(title)
    ? ["YOUR STYLE.", "YOUR RULES."]
    : [title];
  const tagline = english ? settings.hero_tagline_en : settings.hero_tagline;
  const description = english ? settings.hero_description_en : settings.hero_description;
  const shopCta = english ? settings.primary_cta_en : settings.primary_cta;
  const customCta = english ? settings.custom_cta_en : settings.custom_cta;

  return (
    <main className="min-h-screen bg-[#F5F2ED] text-[#191919]">
      <div className="bg-[#23352E] px-4 py-2 text-center text-xs tracking-[0.08em] text-[#F5F2ED]">
        {announcement || (english ? "Designed in Tunisia · made for your everyday" : "Créé en Tunisie · pensé pour le quotidien")}
      </div>
      <StorefrontHeader locale={locale} />

      <section className="campaign-hero grid grid-cols-1 bg-[#F5F2ED] lg:min-h-[calc(100svh-9rem)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="campaign-reveal flex min-w-0 flex-col items-start justify-center px-5 py-11 sm:px-9 sm:py-14 lg:px-9 lg:py-10 xl:px-16 2xl:px-20">
          <p className="mb-5 inline-flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-[#A34030]">
            <span className="h-px w-8 shrink-0 bg-[#A34030]" />
            {eyebrow || (english ? "Tunisian streetwear · Drop 001" : "Streetwear tunisien · Collection 001")}
          </p>
          <h1 className="max-w-full font-serif text-[clamp(2.65rem,10vw,4.25rem)] font-medium leading-[0.94] tracking-[-0.055em] text-[#23352E] [text-wrap:balance] sm:text-6xl lg:max-w-[11ch] lg:text-[clamp(3.5rem,5.1vw,5.5rem)]">
            {titleLines.map((line) => <span key={line} className="block">{line}</span>)}
          </h1>
          <p className="mt-5 text-lg font-medium tracking-tight text-[#23352E] sm:mt-6 sm:text-xl">
            {tagline || (english ? "Wear it your way." : "À porter à ta façon.")}
          </p>
          <p className="mt-3 max-w-xl text-sm leading-7 text-[#191919]/70 sm:mt-4 sm:text-base sm:leading-8">
            {description || (english
              ? "Everyday pieces with a Tunisian soul, made for your own way of showing up."
              : "Des pièces du quotidien inspirées par la Tunisie, pensées pour exprimer ton style.")}
          </p>

          <div className="mt-7 flex w-full flex-col gap-3 sm:mt-8 sm:w-auto sm:flex-row">
            <Link href="/boutique" className="inline-flex min-h-14 items-center justify-between gap-5 bg-[#23352E] px-5 text-sm font-semibold uppercase tracking-[0.1em] text-white transition hover:bg-[#A34030] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A34030] sm:justify-center sm:px-6">
              {shopCta || (english ? "Explore the collection" : "Découvrir la collection")}
              <span aria-hidden="true" className="text-lg">↗</span>
            </Link>
            <Link href="/personnaliser" className="inline-flex min-h-14 items-center justify-between gap-5 border border-[#23352E]/35 px-5 text-sm font-semibold uppercase tracking-[0.08em] text-[#23352E] transition hover:border-[#23352E] hover:bg-[#23352E]/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A34030] sm:justify-center sm:px-6">
              {customCta || (english ? "Make it your own" : "Personnaliser une pièce")}
              <span aria-hidden="true" className="text-lg">↗</span>
            </Link>
          </div>

          <ul className="mt-8 grid w-full grid-cols-1 gap-3 border-t border-[#191919]/15 pt-4 text-xs font-medium uppercase leading-[1.35] tracking-[0.06em] text-[#191919]/70 sm:mt-9 sm:grid-cols-3 sm:gap-2 sm:pt-5">
            <li className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0 text-[#23352E]" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="12" cy="12" r="9" /><path d="m9 15 2-5 5-2-2 5-5 2Z" /><path d="M12 3v2m9 7h-2M5 12H3m9 9v-2" /></svg>
              <span>{english ? "Designed in Tunisia" : "Créé en Tunisie"}</span>
            </li>
            <li className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0 text-[#23352E]" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18M5.6 6.5h12.8m-12.8 11h12.8" /></svg>
              <span>{english ? "Delivery across Tunisia" : "Livraison partout en Tunisie"}</span>
            </li>
            <li className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0 text-[#23352E]" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M20 4c-7 0-13 3.6-13 9a5 5 0 0 0 5 5c5.4 0 8-6 8-14Z" /><path d="M4 21c2-5 5-8 11-12" /></svg>
              <span>{english ? "Considered, lasting quality" : "Qualité durable et soignée"}</span>
            </li>
          </ul>
        </div>

        <figure className="campaign-photo group relative aspect-[10/9] min-w-0 overflow-hidden bg-[#e4ded3] lg:aspect-auto lg:min-h-[calc(100svh-9rem)]">
          <StoreImage
            src={campaignImage}
            alt={english
              ? "Models wearing oversized Clothing by Asma streetwear above the Tunisian coast"
              : "Mannequins en streetwear oversize Clothing by Asma, face à la côte tunisienne"}
            priority
            sizes="(max-width: 1023px) 100vw, 55vw"
            className="object-cover object-[center_45%] transition-transform duration-700 motion-reduce:transition-none group-hover:scale-[1.015]"
            fallback={
              <div className="absolute inset-0 flex items-center justify-center bg-[#e4ded3] px-6 text-center sm:px-10">
                <div className="max-w-sm border-y border-[#23352E]/25 py-7 text-[#23352E]">
                  <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#A34030]">Clothing by Asma · Drop 001</p>
                  <p className="mt-3 font-serif text-3xl tracking-tight sm:text-4xl">{english ? "A story made in Tunisia" : "Une histoire créée en Tunisie"}</p>
                  <p className="mt-4 text-sm leading-6 text-[#23352E]/70">{english ? "Independent streetwear, made to feel like you." : "Un streetwear indépendant, pensé pour te ressembler."}</p>
                </div>
              </div>
            }
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
          <span className="absolute left-4 top-4 border border-white/70 px-3 py-1.5 text-xs uppercase tracking-[0.16em] text-white sm:left-7 sm:top-7 sm:py-2">Tunis · Drop 001</span>
          <div className="absolute bottom-4 left-4 right-4 text-white sm:bottom-7 sm:left-7 sm:right-7">
            <p className="text-xs uppercase tracking-[0.18em] text-white/80">Clothing by Asma</p>
            <p className="mt-1 font-serif text-2xl leading-tight sm:mt-2 sm:text-4xl">{english ? "Made to feel like you" : "Un style qui te ressemble"}</p>
          </div>
        </figure>
      </section>

      <section className="brand-marquee border-y border-[#191919]/10 bg-[#ebe7df]" aria-label={english ? "About Clothing by Asma" : "À propos de Clothing by Asma"}>
        <div className="brand-marquee__track">
          {[0, 1].map((copy) => (
            <div className="brand-marquee__group" key={copy} aria-hidden={copy === 1}>
              {[
                ["01", english ? "Designed in Tunisia" : "Créé en Tunisie"],
                ["02", english ? "Small drops, bold energy" : "Petites séries, grande énergie"],
                ["03", english ? "Made to feel like you" : "Fait pour te ressembler"],
                ["04", english ? "TND · local delivery" : "DT · livraison locale"],
              ].map(([, label]) => (
                <div key={label} className="brand-marquee__item flex items-center justify-center gap-3 border-r border-[#191919]/10 px-5 py-5 text-center sm:py-6 md:px-8">
                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#A34030]" />
                  <span className="text-sm">{label}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {blankProducts.length > 0 && (
        <section className="border-y border-[#191919]/10 bg-[#ebe7df]">
          <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6 md:px-10 md:py-16 lg:px-16">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#A34030]">{english ? "The atelier" : "L’atelier"}</p>
                <h2 className="mt-2 font-serif text-3xl tracking-[-0.04em] sm:mt-3 sm:text-5xl">{english ? "Blank hoodies" : "Hoodies vierges"}</h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-[#191919]/65 sm:text-base sm:leading-7">
                  {english ? "Choose a color, then wear it as is or make it your own." : "Choisis une couleur, puis porte ton hoodie tel quel ou personnalise-le."}
                </p>
              </div>
              <Link href="/personnaliser" className="inline-flex items-center gap-3 text-sm font-medium text-[#23352E] underline underline-offset-4 hover:text-[#A34030]">
                {english ? "Customize a hoodie" : "Personnaliser un hoodie"}<span aria-hidden="true">↗</span>
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
              {blankProducts.map((product, index) => <StoreProductCard key={product.id} product={product} locale={locale} index={index} />)}
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-[1600px] px-4 py-14 sm:px-6 md:px-10 md:py-20 lg:px-16 lg:py-24">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:mb-9 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#A34030]">{english ? "Fresh from the studio" : "Nouveautés du studio"}</p>
            <h2 className="mt-2 font-serif text-3xl tracking-[-0.04em] sm:mt-3 sm:text-5xl">{english ? "The latest drop" : "La nouvelle collection"}</h2>
            <p className="mt-3 text-sm leading-6 text-[#191919]/65 sm:text-base sm:leading-7">
              {english ? "Everyday pieces, designed to feel like you." : "Des pièces du quotidien, pensées pour ton style."}
            </p>
          </div>
          <Link href="/boutique" className="inline-flex items-center gap-3 text-sm font-medium text-[#23352E] underline underline-offset-4 hover:text-[#A34030]">
            {english ? "Shop all pieces" : "Voir toute la collection"}<span aria-hidden="true">↗</span>
          </Link>
        </div>
        {signedProducts.length
          ? <ProductColorGroups products={signedProducts} locale={locale} />
          : <div className="border border-[#D8D0C4] bg-white p-6 text-sm text-[#191919]/70 sm:p-8 sm:text-base">{english ? "The next printed designs are coming soon." : "Les prochains modèles imprimés arrivent bientôt."}</div>}
      </section>

      <section className="mx-auto grid max-w-[1600px] gap-0 px-4 py-14 sm:px-6 md:grid-cols-2 md:px-10 md:py-20 lg:px-16 lg:py-24">
        <div className="relative aspect-[4/3] min-h-[280px] overflow-hidden bg-[#d8d0c4] sm:aspect-[16/10] md:aspect-auto md:min-h-[440px]">
          <StoreImage
            src={storyImage}
            alt={english ? "Clothing by Asma streetwear collection" : "Collection streetwear Clothing by Asma"}
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover object-center"
            fallback={<div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_50%_40%,#ebe4d8_0%,#c7c0b3_54%,#9c9e8b_100%)] font-serif text-5xl text-[#23352E]/50">CBA · تونس</div>}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          <span className="absolute bottom-5 left-5 font-serif text-3xl text-white sm:bottom-8 sm:left-8 sm:text-4xl">{english ? "Your style, your way." : "Ton style, à ta façon."}</span>
        </div>
        <div className="flex flex-col justify-center bg-[#23352E] px-6 py-10 text-[#F5F2ED] sm:px-10 sm:py-14 lg:px-16">
          <p className="text-xs uppercase tracking-[0.18em] text-[#d7a28e]">{english ? "A note from Asma" : "Un mot d’Asma"}</p>
          <h2 className="mt-4 max-w-lg font-serif text-3xl leading-[1.08] tracking-[-0.04em] sm:mt-5 sm:text-5xl">
            {english ? "Not just what you wear. How you show up." : "Plus qu’une tenue : une façon de s’exprimer."}
          </h2>
          <p className="mt-5 max-w-lg text-sm leading-7 text-white/75 sm:mt-6 sm:text-base sm:leading-8">
            {english
              ? "Clothing by Asma is built around the details that make a piece yours: the fit, the color, the words and the feeling. Designed in Tunisia, made for wherever life takes you."
              : "Clothing by Asma célèbre les détails qui rendent une pièce unique : la coupe, la couleur, les mots et l’allure. Imaginée en Tunisie, à porter partout."}
          </p>
          <Link href="/personnaliser" className="mt-7 inline-flex min-h-12 w-fit items-center gap-5 border border-white/50 px-5 py-3 text-sm font-semibold uppercase tracking-[0.08em] transition hover:bg-[#F5F2ED] hover:text-[#23352E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:mt-8">
            {english ? "Create your piece" : "Créer ta pièce"}<span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>

      <section className="border-y border-[#191919]/10 bg-[#ebe7df]">
        <div className="mx-auto max-w-[1600px] px-4 py-14 sm:px-6 md:px-10 md:py-20 lg:px-16 lg:py-24">
          <div className="mb-8 flex items-end justify-between gap-4 sm:mb-9 sm:gap-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#A34030]">{english ? "Find your fit" : "Trouve ta pièce"}</p>
              <h2 className="mt-2 font-serif text-3xl tracking-[-0.04em] sm:mt-3 sm:text-5xl">{english ? "Pick your mood." : "Choisis ton style."}</h2>
            </div>
            <span className="hidden font-serif text-5xl text-[#23352E]/20 sm:block" aria-hidden="true">تونس</span>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {categories.slice(0, 3).map((category, index) => {
              const fallback = fallbackCategories.find((item) => item.slug === category.slug);
              const categoryName = english
                ? category.name_en || fallback?.name_en || category.slug.replaceAll("-", " ")
                : category.name;
              const categoryNote = english
                ? category.note_en || fallback?.note_en
                : category.note;

              return (
                <Link
                  href={category.slug === "custom" ? "/personnaliser" : `/boutique?collection=${encodeURIComponent(category.slug)}`}
                  key={category.slug}
                  className={`group flex min-h-44 flex-col justify-between p-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A34030] sm:min-h-56 sm:p-7 ${index === 1 ? "bg-[#23352E] text-[#F5F2ED]" : "bg-[#d8d0c4] text-[#191919]"}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm tracking-[0.16em] opacity-65">{category.number || String(index + 1).padStart(2, "0")}</span>
                    <span aria-hidden="true" className="text-xl transition group-hover:translate-x-1 group-hover:-translate-y-1">↗</span>
                  </div>
                  <div>
                    <h3 className="font-serif text-2xl tracking-tight sm:text-4xl">{categoryName}</h3>
                    {categoryNote && <p className="mt-2 text-sm opacity-70 sm:text-base">{categoryNote}</p>}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <StoreFooter locale={locale} />
    </main>
  );
}
