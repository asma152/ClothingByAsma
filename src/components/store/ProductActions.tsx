"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/components/store/CartProvider";

export type PurchaseVariant = {
  id: string;
  size: string;
  color: string;
  stock: number;
  price_tnd: number | null;
};

function swatchColor(color: string) {
  const value = color.toLocaleLowerCase();
  if (/noir|black/.test(value)) return "#171717";
  if (/blanc|white|cr[eè]me|cream/.test(value)) return "#f7f4ed";
  if (/gris|gray|grey/.test(value)) return "#929292";
  if (/rouge|red|bordeaux/.test(value)) return "#a32d3c";
  if (/bleu|blue|navy|marine/.test(value)) return "#315c87";
  if (/vert|green|olive/.test(value)) return "#546b4f";
  if (/rose|pink/.test(value)) return "#d891a1";
  if (/jaune|yellow/.test(value)) return "#e2c64e";
  if (/marron|brown|camel/.test(value)) return "#8b6446";
  if (/violet|purple|lilas/.test(value)) return "#9272a8";
  return "#d8d0c4";
}

export function ProductActions({
  product,
  variants,
  priceTnd,
  imageUrl,
  customizable,
  locale,
  selectedColor,
  onColorChange,
}: {
  product: { id: string; slug: string; name: string };
  variants: PurchaseVariant[];
  priceTnd: number | null;
  imageUrl: string | null;
  customizable: boolean;
  locale: "fr" | "en";
  selectedColor: string;
  onColorChange: (color: string) => void;
}) {
  const { addItem } = useCart();
  const colors = useMemo(() => [...new Set(variants.map((variant) => variant.color))], [variants]);
  const sizesForColor = useMemo(
    () => [...new Set(variants.filter((variant) => variant.color === selectedColor).map((variant) => variant.size))],
    [variants, selectedColor],
  );
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState(sizesForColor[0] ?? "");
  const chosenSize = sizesForColor.includes(size) && variants.some((variant) => variant.color === selectedColor && variant.size === size && variant.stock > 0)
    ? size
    : sizesForColor.find((option) => variants.some((variant) => variant.color === selectedColor && variant.size === option && variant.stock > 0)) ?? (sizesForColor.includes(size) ? size : sizesForColor[0] ?? "");
  const selected = variants.find((variant) => variant.color === selectedColor && variant.size === chosenSize);
  const chosenQuantity = Math.min(quantity, selected?.stock ?? 1);
  const [added, setAdded] = useState(false);
  const shownPrice = selected?.price_tnd ?? priceTnd;

  if (!variants.length || shownPrice === null || shownPrice === undefined) {
    return (
      <div className="mt-8 space-y-4">
        <p className="text-base text-[#191919]/65">{locale === "fr" ? "Les tailles, couleurs ou prix ne sont pas encore disponibles." : "Sizes, colors, or prices are not available yet."}</p>
        {customizable && variants.some((variant) => variant.stock > 0) && <Link href={`/personnaliser?product=${encodeURIComponent(product.slug)}`} className="inline-flex border border-[#191919] px-5 py-3 text-base">{locale === "fr" ? "Personnaliser ce hoodie vierge · sur devis" : "Customize this blank hoodie · request a quote"}</Link>}
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      <p className="text-xl font-semibold">{shownPrice.toFixed(3)} DT</p>
      {customizable && <p className="border-l-2 border-[#A34030] bg-[#F5F2ED] px-4 py-3 text-sm leading-6 text-[#191919]/75">{locale === "fr" ? "Hoodie vierge : commande-le tel quel, ou envoie un projet de personnalisation. Le devis est confirmé avant fabrication." : "Blank hoodie: order it as is, or send a customization idea. The custom quote is confirmed before production."}</p>}
      {colors.length > 1 && <div>
        <p className="text-base font-medium">{locale === "fr" ? "Couleur" : "Color"}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {colors.map((option) => {
            const isSelected = selectedColor === option;
            return <button key={option} type="button" aria-label={option} aria-pressed={isSelected} onClick={() => { setQuantity(1); onColorChange(option); }} className={`inline-flex min-h-12 items-center gap-2 border px-3 py-2 text-base transition ${isSelected ? "border-[#191919] ring-1 ring-[#191919]" : "border-[#D8D0C4] hover:border-[#191919]"}`}>
              <span aria-hidden="true" className="h-5 w-5 rounded-full border border-black/15" style={{ backgroundColor: swatchColor(option) }} />{option}
            </button>;
          })}
        </div>
      </div>}
      <div>
        <p className="text-base font-medium">{locale === "fr" ? "Taille" : "Size"}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {sizesForColor.map((option) => {
            const stock = variants.find((variant) => variant.color === selectedColor && variant.size === option)?.stock ?? 0;
            const isSelected = chosenSize === option;
            return <button key={option} type="button" disabled={stock < 1} aria-pressed={isSelected} onClick={() => { setSize(option); setQuantity(1); }} className={`min-h-12 min-w-14 border px-4 text-base transition disabled:cursor-not-allowed disabled:opacity-35 ${isSelected ? "border-[#191919] bg-[#191919] text-white" : "border-[#191919]/55 hover:border-[#191919]"}`}>{option}</button>;
          })}
        </div>
      </div>
      {!selected || selected.stock < 1 ? (
        <p className="text-base text-red-800">{locale === "fr" ? "Cette variante est en rupture de stock." : "This option is out of stock."}</p>
      ) : <>
        <p className="text-sm text-[#191919]/60">{selected.stock} {locale === "fr" ? "en stock" : "in stock"}</p>
        <div>
          <p className="text-base font-medium">{locale === "fr" ? "Quantité" : "Quantity"}</p>
          <div className="mt-2 inline-flex h-12 items-center border border-[#191919]/55">
            <button type="button" aria-label={locale === "fr" ? "Diminuer la quantité" : "Decrease quantity"} disabled={quantity <= 1} onClick={() => setQuantity((current) => Math.max(1, current - 1))} className="h-full w-12 text-xl disabled:opacity-35">−</button>
            <span aria-live="polite" className="min-w-12 text-center text-base">{chosenQuantity}</span>
            <button type="button" aria-label={locale === "fr" ? "Augmenter la quantité" : "Increase quantity"} disabled={chosenQuantity >= selected.stock} onClick={() => setQuantity((current) => Math.min(selected.stock, current + 1))} className="h-full w-12 text-xl disabled:opacity-35">+</button>
          </div>
        </div>
      </>}
      <button
        type="button"
        disabled={!selected || selected.stock < 1}
        onClick={() => {
          if (!selected || !shownPrice || selected.stock < chosenQuantity) return;
          addItem({
            variantId: selected.id,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            imageUrl,
            size: selected.size,
            color: selected.color,
            unitPriceTnd: shownPrice,
            quantity: chosenQuantity,
            stock: selected.stock,
          });
          setAdded(true);
          window.setTimeout(() => setAdded(false), 2500);
        }}
        className="min-h-14 w-full bg-[#191919] px-6 py-4 text-sm font-semibold uppercase tracking-[0.12em] text-white transition hover:bg-[#A34030] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {added ? (locale === "fr" ? "Ajouté au panier" : "Added to cart") : (customizable ? (locale === "fr" ? "Commander ce hoodie vierge" : "Order this blank hoodie") : (locale === "fr" ? "Ajouter au panier" : "Add to cart"))}
      </button>
      {customizable && <Link href={`/personnaliser?product=${encodeURIComponent(product.slug)}`} className="block min-h-12 border border-[#191919] px-4 py-3 text-center text-base underline underline-offset-4">{locale === "fr" ? "Personnaliser ce hoodie vierge · demander un devis" : "Customize this blank hoodie · request a quote"}</Link>}
    </div>
  );
}
