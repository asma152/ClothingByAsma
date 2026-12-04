"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { CatalogProduct } from "@/lib/catalog";
import type { Locale } from "@/lib/locale";
import { normalizeProductColor } from "@/lib/product-colors";
import { useFavorites } from "@/components/store/FavoritesProvider";

function colorValue(name: string) {
  const color = name.toLocaleLowerCase();
  if (/noir|black|k7al/.test(color)) return "#202020";
  if (/gris|gray|grey/.test(color)) return "#929292";
  if (/blanc|white|cream|cr[eè]me|sable|beige/.test(color)) return "#eee9df";
  if (/olive|vert|green/.test(color)) return "#63745a";
  if (/bordeaux|rouge|red|wine/.test(color)) return "#8c3f42";
  if (/bleu|blue|navy/.test(color)) return "#58768f";
  if (/rose|pink/.test(color)) return "#d68fa4";
  if (/marron|brown|chocolat/.test(color)) return "#765844";
  return "#d8d0c4";
}

function productPrice(product: CatalogProduct) {
  const prices = product.variants.map((variant) => variant.price_tnd).filter((price): price is number => price !== null);
  const value = product.price_tnd ?? (prices.length ? Math.min(...prices) : null);
  return value === null ? null : `${Number(value).toFixed(3)} DT`;
}

export function StoreProductCard({ product, locale, index = 0, initialColor }: { product: CatalogProduct; locale: Locale; index?: number; initialColor?: string }) {
  const english = locale === "en";
  const productColors = [...new Set(product.variants.map((variant) => variant.color))];
  const [selectedColor, setSelectedColor] = useState(initialColor ?? productColors[0] ?? "");
  const [imageFailed, setImageFailed] = useState(false);
  const [alternateImageFailed, setAlternateImageFailed] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(product.id);
  const image = useMemo(() => {
    const selectedColorKey = normalizeProductColor(selectedColor);
    const colorImage = product.images.find((item) => normalizeProductColor(item.color) === selectedColorKey);
    const genericImage = product.images.find((item) => !normalizeProductColor(item.color));
    const productColors = new Set(product.variants.map((variant) => normalizeProductColor(variant.color)).filter(Boolean));
    const onlyColorFallback = productColors.size === 1 ? product.images[0] : undefined;
    return colorImage ?? genericImage ?? onlyColorFallback ?? (product.images.every((item) => !item.color) ? product.images[0] : undefined);
  }, [product.images, product.variants, selectedColor]);
  const imageUrl = image?.image_url ?? image?.url ?? image?.public_url ?? null;
  const alternateImage = useMemo(() => {
    if (!image) return undefined;
    const selectedImageColor = normalizeProductColor(image.color ?? "");
    const otherImages = product.images.filter((item) => item.id !== image.id && Boolean(item.image_url ?? item.url ?? item.public_url));
    return otherImages.find((item) => normalizeProductColor(item.color ?? "") === selectedImageColor)
      ?? otherImages.find((item) => !normalizeProductColor(item.color ?? ""));
  }, [image, product.images]);
  const alternateImageUrl = alternateImage?.image_url ?? alternateImage?.url ?? alternateImage?.public_url ?? null;
  const sizes = [...new Set(product.variants.filter((variant) => !selectedColor || variant.color === selectedColor).map((variant) => variant.size))];
  const price = productPrice(product);

  return (
    <article className="group min-w-0">
      <div className="relative">
        <Link href={`/boutique/${product.slug}`} aria-label={`${product.name}${price ? `, ${price}` : ""}`} className="group/image block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A34030]">
          <div className={`relative aspect-[4/5] overflow-hidden ${index % 2 ? "bg-[#ebe7df]" : "bg-[#e6e0d5]"}`}>
            {imageUrl && !imageFailed
              ? <>
                <Image key={image?.id ?? imageUrl} src={imageUrl} alt={image?.alt_text || product.name} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" unoptimized onError={() => setImageFailed(true)} className="object-cover object-center transition duration-700 group-hover:scale-[1.025] group-hover/image:opacity-0" />
                {alternateImageUrl && !alternateImageFailed && <Image key={alternateImage?.id ?? alternateImageUrl} src={alternateImageUrl} alt={alternateImage?.alt_text || (english ? `${product.name} back view` : `${product.name} - autre face`)} fill sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" unoptimized onError={() => setAlternateImageFailed(true)} className="object-cover object-center opacity-0 transition duration-700 group-hover:scale-[1.025] group-hover/image:opacity-100" />}
              </>
              : <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-[#23352E]/60"><span className="font-serif text-5xl sm:text-6xl">CBA.</span><span className="text-xs uppercase tracking-[0.18em]">Tunis · 001</span></div>}
            {product.is_customizable && <span className="absolute left-2 top-2 max-w-[calc(100%-1rem)] bg-[#F5F2ED]/95 px-2 py-1.5 text-[0.65rem] font-medium uppercase leading-4 tracking-[0.08em] sm:left-4 sm:top-4 sm:px-3 sm:py-2 sm:text-xs">{english ? "Blank · wear or customize" : "Vierge · à porter ou personnaliser"}</span>}
            <span aria-hidden="true" className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F2ED] text-lg transition group-hover:bg-[#23352E] group-hover:text-white sm:bottom-4 sm:right-4 sm:h-11 sm:w-11 sm:text-xl">↗</span>
          </div>
        </Link>
        <button
          type="button"
          aria-label={favorite ? (english ? `Remove ${product.name} from favorites` : `Retirer ${product.name} des favoris`) : (english ? `Add ${product.name} to favorites` : `Ajouter ${product.name} aux favoris`)}
          aria-pressed={favorite}
          onClick={() => toggleFavorite(product.id)}
          className={`absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F2ED]/95 shadow-sm transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A34030] sm:right-3 sm:top-3 sm:h-11 sm:w-11 ${favorite ? "text-[#A34030]" : "text-[#191919]"}`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill={favorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6"><path d="M20.8 8.7c0 5-8.8 11-8.8 11s-8.8-6-8.8-11A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 8.8 2.7Z" /></svg>
        </button>
      </div>

      <Link href={`/boutique/${product.slug}`} className="block pt-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A34030] sm:pt-4">
        <div className="flex min-h-12 items-start justify-between gap-2 sm:min-h-14">
          <h3 className="line-clamp-2 min-w-0 text-sm font-medium leading-5 tracking-tight sm:text-lg sm:leading-6">{product.name}</h3>
          <p className="shrink-0 pt-0.5 text-right text-xs font-medium sm:pt-1 sm:text-sm">{price ?? (english ? "Coming soon" : "Bientôt")}</p>
        </div>
        <p className="mt-1 truncate text-xs leading-5 text-[#191919]/60 sm:text-sm">{sizes.length ? sizes.join(" · ") : (english ? "Sizes to confirm" : "Tailles à confirmer")}</p>
      </Link>

      {productColors.length > 0 && (
        <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1 sm:mt-3 sm:gap-2" role="group" aria-label={english ? "Available colors" : "Couleurs disponibles"}>
          {productColors.slice(0, 6).map((color) => (
            <button key={color} type="button" aria-label={color} aria-pressed={selectedColor === color} title={color} onClick={() => { setSelectedColor(color); setImageFailed(false); setAlternateImageFailed(false); }} className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition ${selectedColor === color ? "border-[#23352E]" : "border-transparent"}`}>
              <span className="h-4 w-4 rounded-full border border-black/10" style={{ backgroundColor: colorValue(color) }} />
            </button>
          ))}
          <span className="max-w-full truncate text-xs text-[#191919]/60">{selectedColor}</span>
        </div>
      )}
    </article>
  );
}
