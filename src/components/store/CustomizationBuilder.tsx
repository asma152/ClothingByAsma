"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import type { CatalogProduct } from "@/lib/catalog";
import type { Locale } from "@/lib/locale";
import { normalizeProductColor } from "@/lib/product-colors";
import { CUSTOMIZATION_FEE_TND } from "@/lib/pricing";

const placements = [
  { value: "centre", fr: "Devant · centre", en: "Front · center", x: 150, y: 168 },
  { value: "poitrine", fr: "Poitrine gauche", en: "Left chest", x: 191, y: 137 },
  { value: "dos", fr: "Dos", en: "Back", x: 150, y: 166 },
  { value: "manche", fr: "Manche", en: "Sleeve", x: 222, y: 165 },
];

function imageForColor(product: CatalogProduct, color: string) {
  const colorKey = normalizeProductColor(color);
  const image = product.images.find((item) => normalizeProductColor(item.color) === colorKey)
    ?? product.images.find((item) => !normalizeProductColor(item.color))
    ?? (new Set(product.variants.map((variant) => normalizeProductColor(variant.color)).filter(Boolean)).size === 1 ? product.images[0] : undefined);
  return image?.image_url ?? image?.url ?? image?.public_url ?? null;
}

export function CustomizationBuilder({
  locale,
  products,
  initialProduct,
}: {
  locale: Locale;
  products: CatalogProduct[];
  initialProduct?: string;
}) {
  const english = locale === "en";
  const sellableProducts = useMemo(() => products.filter((product) => product.variants.some((variant) => variant.stock > 0)), [products]);
  const [productId, setProductId] = useState(() => sellableProducts.find((item) => item.slug === initialProduct || item.id === initialProduct)?.id ?? sellableProducts[0]?.id ?? "");
  const product = sellableProducts.find((item) => item.id === productId) ?? sellableProducts[0];
  const colors = [...new Set((product?.variants ?? []).filter((variant) => variant.stock > 0).map((variant) => variant.color))];
  const [color, setColor] = useState(colors[0] ?? "");
  const sizes = [...new Set((product?.variants ?? []).filter((variant) => variant.color === color && variant.stock > 0).map((variant) => variant.size))];
  const [size, setSize] = useState(sizes[0] ?? "");
  const selectedSize = sizes.includes(size) ? size : sizes[0] ?? "";
  const variant = product?.variants.find((item) => item.color === color && item.size === selectedSize && item.stock > 0);
  const basePrice = variant?.price_tnd ?? product?.price_tnd ?? null;
  const estimatedTotal = basePrice === null ? null : Number(basePrice) + CUSTOMIZATION_FEE_TND;
  const [placement, setPlacement] = useState(placements[0]);
  const [designText, setDesignText] = useState("");
  const [referencePhoto, setReferencePhoto] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const garmentImage = product ? imageForColor(product, color) : null;

  function selectProduct(id: string) {
    const next = sellableProducts.find((item) => item.id === id);
    setProductId(id);
    setColor(next?.variants.find((item) => item.stock > 0)?.color ?? "");
    setSize(next?.variants.find((item) => item.stock > 0)?.size ?? "");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!product || !variant) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    if (form.get("website")) return;
    setBusy(true); setStatus(""); setError("");
    try {
      const request = new FormData();
      request.set("name", String(form.get("name") ?? ""));
      request.set("phone", String(form.get("phone") ?? ""));
      request.set("email", String(form.get("email") ?? ""));
      request.set("productId", product.id);
      request.set("variantId", variant.id);
      request.set("size", variant.size);
      request.set("color", variant.color);
      request.set("note", String(form.get("note") ?? ""));
      request.set("website", String(form.get("website") ?? ""));
      request.set("design", JSON.stringify({
        text: designText,
        placement: placement.value,
        productSlug: product.slug,
        variantId: variant.id,
        colorHex: "#23352E",
      }));
      if (referencePhoto) request.set("referencePhoto", referencePhoto);
      const response = await fetch("/api/quotes", { method: "POST", body: request });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setError(english ? "We could not send your request. Check your contact details and try again." : result.error ?? "La demande n’a pas pu être envoyée.");
        return;
      }
      setStatus(english ? "Request sent. We’ll contact you to confirm the design and price." : "Demande envoyée. Nous te contacterons pour confirmer le design et le prix.");
      formElement.reset();
      setDesignText("");
      setReferencePhoto(null);
    } catch {
      setError(english ? "Connection failed. Please try again." : "Connexion impossible. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  if (!sellableProducts.length) {
    return <section className="mt-8 border border-[#D8D0C4] bg-white p-7 md:p-10"><p className="text-xs uppercase tracking-[0.2em] text-[#A34030]">CLOTHING BY ASMA · ATELIER</p><h2 className="mt-3 font-serif text-3xl">{english ? "Blank hoodies, made yours." : "Hoodies vierges, à ta façon."}</h2><p className="mt-3 max-w-xl text-base leading-7 text-[#191919]/65">{english ? "Our blank hoodie selection is being prepared. Check back soon." : "La sélection de hoodies vierges arrive bientôt. Active un hoodie vierge personnalisable dans l’espace admin pour l’ajouter ici."}</p><Link href="/boutique" className="mt-6 inline-flex border border-[#191919] px-5 py-3 text-sm">{english ? "Explore the shop" : "Voir la boutique"}</Link></section>;
  }

  return (
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_1.05fr]">
      <section className="overflow-hidden border border-[#D8D0C4] bg-[#e6e0d5] p-5 sm:p-7 lg:sticky lg:top-4">
        <div className="mb-4 flex items-center justify-between gap-3"><p className="text-xs font-semibold uppercase tracking-[0.18em]">{english ? "Live studio preview" : "Aperçu live · atelier CBA"}</p><span className="border border-[#23352E]/25 px-3 py-1.5 text-xs">{english ? "2D" : "2D · face"}</span></div>
        <div className="relative mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden bg-[#d8d0c4]">
          {garmentImage ? <Image src={garmentImage} alt={`${product.name} · ${color}`} fill sizes="(max-width: 1024px) 90vw, 42vw" unoptimized className="object-contain mix-blend-multiply" /> : (
            <svg viewBox="0 0 300 340" role="img" aria-label={english ? "Blank hoodie preview" : "Aperçu du hoodie vierge"} className="absolute inset-0 h-full w-full p-7 drop-shadow-xl">
              <path d="M103 67 Q105 20 150 20 Q195 20 197 67 L230 82 L287 139 L250 199 L217 178 L222 312 Q150 330 78 312 L83 178 L50 199 L13 139 L70 82 Z" fill={color.toLocaleLowerCase().includes("blanc") || color.toLocaleLowerCase().includes("crème") ? "#F5F2ED" : "#23352E"} />
              <path d="M104 67 Q110 113 150 120 Q190 113 196 67 L177 60 Q150 91 123 60 Z" fill="#171b18" />
              <path d="M115 72 Q150 145 185 72" fill="none" stroke="#d8d0c4" strokeWidth="3" />
            </svg>
          )}
          {designText && <span className="absolute left-1/2 top-[50%] max-w-[48%] -translate-x-1/2 -translate-y-1/2 rounded-sm bg-white/75 px-2 py-1 text-center text-xs font-bold text-[#191919] shadow" style={{ top: `${Math.max(25, Math.min(70, placement.y / 3.4))}%` }}>{designText.slice(0, 24)}</span>}
          <span className="absolute bottom-3 left-3 bg-white/85 px-3 py-2 text-xs font-medium">{product.name} · {size} · {color}</span>
        </div>
        <p className="mt-4 text-sm leading-6 text-[#191919]/65">{english ? "Preview your blank hoodie and placement. The atelier confirms the final artwork and quote with you." : "Choisis ton hoodie vierge et l’emplacement. L’atelier confirme avec toi le visuel final et le devis avant fabrication."}</p>
      </section>

      <form onSubmit={submit} className="space-y-6 border border-[#D8D0C4] bg-white p-5 sm:p-8">
        <div><p className="text-xs uppercase tracking-[0.2em] text-[#A34030]">01 · {english ? "Choose your blank" : "Choisis ton hoodie vierge"}</p><h2 className="mt-2 font-serif text-3xl">{english ? "Build your piece." : "Crée ta pièce."}</h2></div>
        <div className="grid gap-3 sm:grid-cols-2">{sellableProducts.map((item) => {
          const image = imageForColor(item, item.variants.find((row) => row.stock > 0)?.color ?? "");
          const active = item.id === product.id;
          return <button key={item.id} type="button" aria-pressed={active} onClick={() => selectProduct(item.id)} className={`flex min-h-24 items-center gap-3 border p-3 text-left transition ${active ? "border-[#23352E] bg-[#23352E]/5 ring-1 ring-[#23352E]" : "border-[#D8D0C4] hover:border-[#23352E]"}`}>
            <span className="relative h-20 w-16 shrink-0 overflow-hidden bg-[#e6e0d5]">{image && <Image src={image} alt="" fill sizes="64px" unoptimized className="object-cover" />}</span>
            <span><span className="block font-medium">{item.name}</span><span className="mt-1 block text-xs text-[#191919]/60">{new Set(item.variants.filter((row) => row.stock > 0).map((row) => row.color)).size} {english ? "colors" : "coloris"} · {english ? "in stock" : "disponible"}</span></span>
          </button>;
        })}</div>

        <div><p className="text-sm font-medium">02 · {english ? "Color" : "Couleur"}</p><div className="mt-2 flex flex-wrap gap-2">{colors.map((option) => <button key={option} type="button" aria-pressed={color === option} onClick={() => { setColor(option); setSize(""); }} className={`min-h-11 border px-4 text-sm ${color === option ? "border-[#23352E] bg-[#23352E] text-white" : "border-[#D8D0C4]"}`}>{option}</button>)}</div></div>
        <div><p className="text-sm font-medium">03 · {english ? "Available size" : "Taille disponible"}</p><div className="mt-2 flex flex-wrap gap-2">{sizes.map((option) => <button key={option} type="button" aria-pressed={selectedSize === option} onClick={() => setSize(option)} className={`min-h-11 min-w-12 border px-3 text-sm ${selectedSize === option ? "border-[#23352E] bg-[#23352E] text-white" : "border-[#D8D0C4]"}`}>{option}</button>)}</div><p className="mt-2 text-xs text-[#191919]/55">{english ? "Only sizes currently in stock are shown." : "Seules les tailles actuellement en stock sont proposées."}</p></div>
        <div><p className="text-sm font-medium">04 · {english ? "Design placement" : "Emplacement du design"}</p><div className="mt-2 grid grid-cols-2 gap-2">{placements.map((option) => <button key={option.value} type="button" aria-pressed={placement.value === option.value} onClick={() => setPlacement(option)} className={`min-h-11 border px-3 text-left text-sm ${placement.value === option.value ? "border-[#23352E] bg-[#23352E]/5" : "border-[#D8D0C4]"}`}>{english ? option.en : option.fr}</button>)}</div></div>
        <label className="block text-sm">{english ? "Text idea (optional)" : "Texte à intégrer (facultatif)"}<input maxLength={80} value={designText} onChange={(event) => setDesignText(event.target.value)} placeholder={english ? "Your words or initials" : "Un mot, tes initiales…"} className="mt-2 min-h-12 w-full border border-[#D8D0C4] p-3" /></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm">{english ? "Your name" : "Ton nom"}<input name="name" minLength={2} maxLength={100} required className="mt-2 min-h-12 w-full border border-[#D8D0C4] p-3" /></label><label className="block text-sm">{english ? "Phone" : "Téléphone"}<input name="phone" type="tel" pattern="[+0-9 ()-]{8,20}" required className="mt-2 min-h-12 w-full border border-[#D8D0C4] p-3" /></label></div>
        <label className="block text-sm">Email <span className="text-[#191919]/50">({english ? "optional" : "facultatif"})</span><input name="email" type="email" maxLength={254} className="mt-2 min-h-12 w-full border border-[#D8D0C4] p-3" /></label>
        <label className="block text-sm">{english ? "Show us your inspiration" : "Montre-nous ton inspiration"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setReferencePhoto(event.target.files?.[0] ?? null)} className="mt-2 block w-full border border-[#D8D0C4] bg-white p-3" /><span className="mt-1 block text-xs text-[#191919]/55">{english ? "JPG, PNG or WebP · 5 MB max · private to the atelier" : "JPG, PNG ou WebP · 5 Mo max · visible uniquement par l’atelier"}</span>{referencePhoto && <span className="mt-1 block text-sm">{referencePhoto.name}</span>}</label>
        <label className="block text-sm">{english ? "Tell us more" : "Précise ton idée"}<textarea name="note" rows={4} maxLength={2000} placeholder={english ? "Colors, artwork, finish, deadline…" : "Couleurs, motif, finition, délai souhaité…"} className="mt-2 w-full border border-[#D8D0C4] p-3" /></label>
        <label aria-hidden="true" className="hidden">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        {variant && <div className="space-y-2 border-y border-[#D8D0C4] py-4 text-sm"><div className="flex justify-between gap-4"><span>{english ? "Blank hoodie" : "Hoodie vierge"}</span><strong>{basePrice === null ? (english ? "To confirm" : "À confirmer") : `${Number(basePrice).toFixed(3)} DT`}</strong></div><div className="flex justify-between gap-4"><span>{english ? "Customization fee" : "Frais de personnalisation"}</span><strong>+ {CUSTOMIZATION_FEE_TND.toFixed(3)} DT</strong></div><div className="flex justify-between gap-4 border-t border-[#D8D0C4] pt-2 text-base font-semibold"><span>{english ? "Estimated total" : "Total estimé"}</span><strong>{estimatedTotal === null ? (english ? "To confirm" : "À confirmer") : `${estimatedTotal.toFixed(3)} DT`}</strong></div><p className="text-xs text-[#191919]/55">{english ? "The 10 DT customization fee is included in this estimate." : "Les 10 DT de personnalisation sont inclus dans ce total."}</p></div>}
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}{status && <p role="status" className="text-sm text-green-800">{status}</p>}
        <button disabled={busy || !variant} className="min-h-14 w-full bg-[#23352E] p-4 text-sm font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#A34030] disabled:opacity-50">{busy ? (english ? "Sending…" : "Envoi…") : (english ? "Send my project" : "Envoyer mon projet à l’atelier")}</button>
      </form>
    </div>
  );
}
