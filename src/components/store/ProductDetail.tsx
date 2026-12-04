"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import type { CatalogProduct } from "@/lib/catalog";
import type { Locale } from "@/lib/locale";
import { normalizeProductColor } from "@/lib/product-colors";
import { ProductActions } from "@/components/store/ProductActions";
import { useFavorites } from "@/components/store/FavoritesProvider";

export function ProductDetail({ product, locale }: { product: CatalogProduct; locale: Locale }) {
  const english = locale === "en";
  const { isFavorite, toggleFavorite } = useFavorites();
  const favorite = isFavorite(product.id);
  const sizes = [...new Set(product.variants.map((variant) => variant.size))];
  const colors = [...new Set(product.variants.map((variant) => variant.color))];
  const [selectedColor, setSelectedColor] = useState(product.variants[0]?.color ?? "");
  const [activeImage, setActiveImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [unavailableImages, setUnavailableImages] = useState<string[]>([]);
  const colorImages = useMemo(() => {
    const usable = product.images.filter((image) => !unavailableImages.includes(image.id));
    const selectedColorKey = normalizeProductColor(selectedColor);
    const assigned = usable.filter((image) => normalizeProductColor(image.color) === selectedColorKey);
    const general = usable.filter((image) => !normalizeProductColor(image.color));
    if (assigned.length) return assigned;
    if (general.length) return general;
    const productColors = new Set(product.variants.map((variant) => normalizeProductColor(variant.color)).filter(Boolean));
    return productColors.size === 1 ? usable : [];
  }, [product.images, product.variants, selectedColor, unavailableImages]);
  const safeImageIndex = Math.min(activeImage, Math.max(0, colorImages.length - 1));
  const selectedImage = colorImages[safeImageIndex];
  const imageUrl = selectedImage?.image_url ?? selectedImage?.url ?? selectedImage?.public_url ?? null;
  const description = english
    ? product.description_en || "A Clothing by Asma piece, made for your style."
    : product.description;

  function changeImage(offset: number) {
    if (!colorImages.length) return;
    setActiveImage((safeImageIndex + offset + colorImages.length) % colorImages.length);
  }

  useEffect(() => {
    if (!lightboxOpen) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowRight" && colorImages.length) setActiveImage((current) => (current + 1) % colorImages.length);
      if (event.key === "ArrowLeft" && colorImages.length) setActiveImage((current) => (current - 1 + colorImages.length) % colorImages.length);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxOpen, colorImages.length]);

  return (
    <div className="mt-8 grid gap-10 md:grid-cols-[1.15fr_0.85fr] lg:gap-14">
      <div>
        {colorImages.length ? <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {colorImages.map((image, index) => {
            const url = image.image_url ?? image.url ?? image.public_url;
            return url ? <button key={image.id} type="button" onClick={() => { setActiveImage(index); setLightboxOpen(true); }} aria-label={`${english ? "Enlarge product photo" : "Agrandir la photo"} ${index + 1}`} className={`group relative aspect-[3/4] cursor-zoom-in overflow-hidden bg-[#ebe7df] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A34030] ${colorImages.length === 1 ? "col-span-2" : ""}`}>
              <Image src={url} alt={image.alt_text || `${product.name} ${selectedColor}`} fill sizes="(max-width: 768px) 50vw, 35vw" priority={index === 0} unoptimized onError={() => setUnavailableImages((current) => current.includes(image.id) ? current : [...current, image.id])} className="object-cover transition duration-500 group-hover:scale-[1.025]" />
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-[#F5F2ED]/95 px-3 py-2 text-xs font-semibold text-[#191919] shadow-sm"><svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /><path d="M10.8 7.5v6.6M7.5 10.8h6.6" /></svg>{english ? "Enlarge" : "Agrandir"}</span>
            </button> : null;
          })}
        </div> : <div className="flex aspect-[3/4] items-center justify-center bg-[#ebe7df] p-8 text-center text-lg text-[#191919]/65">{english ? `Photos for ${selectedColor || "this color"} are coming soon` : `Photos ${selectedColor ? `du coloris ${selectedColor}` : "du hoodie"} bientôt disponibles`}</div>}
        {colorImages.length > 0 && <p className="mt-3 text-sm text-[#191919]/55">{english ? "Tap or click directly on a photo to enlarge it." : "Clique ou touche directement une photo pour l’agrandir."}</p>}
      </div>

      <section className="py-2 md:py-6">
        <p className="text-sm uppercase tracking-[0.2em]">CLOTHING BY ASMA</p>
        <div className="mt-4 flex items-start justify-between gap-4"><h1 className="font-serif text-4xl font-medium tracking-tight sm:text-5xl">{product.name}</h1><button type="button" aria-pressed={favorite} aria-label={favorite ? (english ? "Remove from favorites" : "Retirer des favoris") : (english ? "Add to favorites" : "Ajouter aux favoris")} onClick={() => toggleFavorite(product.id)} className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#191919]/20 transition hover:border-[#A34030] ${favorite ? "text-[#A34030]" : ""}`}><svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5" fill={favorite ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6"><path d="M20.8 8.7c0 5-8.8 11-8.8 11s-8.8-6-8.8-11A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 8.8 2.7Z" /></svg></button></div>
        <p className="mt-4 text-xl font-medium">{product.price_tnd == null ? (english ? "Price coming soon" : "Prix bientôt disponible") : `${Number(product.price_tnd).toFixed(3)} DT`}</p>
        {description && <p className="mt-6 whitespace-pre-line text-base leading-8 text-[#191919]/75">{description}</p>}

        <div className="mt-8 grid gap-6 border-y border-[#D8D0C4] py-6 sm:grid-cols-2">
          <div><h2 className="text-base font-medium">{english ? "Available sizes" : "Tailles disponibles"}</h2><p className="mt-2 text-base text-[#191919]/70">{sizes.length ? sizes.join(" · ") : (english ? "To be confirmed" : "À confirmer")}</p></div>
          <div><h2 className="text-base font-medium">{english ? "Available colors" : "Couleurs disponibles"}</h2><p className="mt-2 text-base text-[#191919]/70">{colors.length ? colors.join(" · ") : (english ? "To be confirmed" : "À confirmer")}</p></div>
        </div>

        <ProductActions
          product={{ id: product.id, slug: product.slug, name: product.name }}
          variants={product.variants}
          priceTnd={product.price_tnd}
          imageUrl={imageUrl}
          customizable={product.is_customizable}
          locale={locale}
          selectedColor={selectedColor}
          onColorChange={(color) => { setSelectedColor(color); setActiveImage(0); setLightboxOpen(false); }}
        />
        <p className="mt-8 border-l-2 border-[#A34030] pl-4 text-base">Créé pour ton style, en Tunisie.</p>
      </section>

      {lightboxOpen && selectedImage && imageUrl && <div role="dialog" aria-modal="true" aria-label={english ? "Product photo viewer" : "Galerie photo du produit"} onClick={() => setLightboxOpen(false)} className="fixed inset-0 z-[70] flex animate-[lightbox-in_.2s_ease-out] items-center justify-center bg-black/90 p-4 sm:p-10">
        <button type="button" aria-label={english ? "Close photo" : "Fermer la photo"} onClick={() => setLightboxOpen(false)} className="absolute right-5 top-5 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl">×</button>
        {colorImages.length > 1 && <button type="button" aria-label={english ? "Previous photo" : "Photo précédente"} onClick={(event) => { event.stopPropagation(); changeImage(-1); }} className="absolute left-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl sm:left-8">‹</button>}
        <div className="relative h-full w-full max-w-5xl" onClick={(event) => event.stopPropagation()}><Image key={selectedImage.id} src={imageUrl} alt={selectedImage.alt_text || `${product.name} ${selectedColor}`} fill sizes="95vw" unoptimized onError={() => setUnavailableImages((current) => current.includes(selectedImage.id) ? current : [...current, selectedImage.id])} className="animate-[photo-in_.28s_ease-out] object-contain" /></div>
        {colorImages.length > 1 && <button type="button" aria-label={english ? "Next photo" : "Photo suivante"} onClick={(event) => { event.stopPropagation(); changeImage(1); }} className="absolute right-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl sm:right-8">›</button>}
        <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-2 text-sm text-white">{safeImageIndex + 1} / {colorImages.length} · {selectedColor}</span>
      </div>}
    </div>
  );
}
