"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useCart } from "@/components/store/CartProvider";
import type { Locale } from "@/lib/locale";

function CartProductImage({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  return <div className="relative aspect-[3/4] overflow-hidden bg-[#e6e0d5]">
    {src && !failed ? <Image src={src} alt={name} fill sizes="96px" unoptimized onError={() => setFailed(true)} className="object-cover" /> : <div className="absolute inset-0 flex items-center justify-center font-serif text-2xl text-[#23352E]/65">CBA.</div>}
  </div>;
}

function money(value: number) {
  return `${value.toFixed(3)} DT`;
}

export function CartView({ locale }: { locale: Locale }) {
  const { items, ready, subtotalTnd, setQuantity, removeItem } = useCart();
  const english = locale === "en";
  if (!ready) return <p className="mt-8 text-sm">{english ? "Loading cart…" : "Chargement du panier…"}</p>;

  return (
    <>
      {items.length === 0 ? (
        <div className="mt-8 border border-[#D8D0C4] bg-white p-8">
          <p>{english ? "Your cart is empty." : "Ton panier est vide."}</p>
          <Link href="/boutique" className="mt-5 inline-block bg-[#191919] px-5 py-3 text-sm text-white">{english ? "Browse the shop" : "Voir la boutique"}</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            {items.map((item) => (
              <article key={item.variantId} className="grid grid-cols-[76px_1fr] gap-4 border border-[#D8D0C4] bg-white p-4 sm:grid-cols-[96px_1fr_auto] sm:items-center">
                <CartProductImage src={item.imageUrl} name={item.name} />
                <div>
                  <h2 className="font-semibold">{item.name}</h2>
                  <p className="mt-1 text-xs text-[#191919]/60">{english ? "Size" : "Taille"} {item.size} · {english ? "Color" : "Couleur"} {item.color}</p>
                  <p className="mt-2 text-sm">{money(item.unitPriceTnd)}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <label className="text-xs">{english ? "Qty" : "Qté"}
                      <input aria-label={`${english ? "Quantity" : "Quantité"} ${item.name}`} type="number" min="1" max={Math.max(1, item.stock)} value={item.quantity} onChange={(event) => setQuantity(item.variantId, Number(event.target.value))} className="ml-2 w-16 border border-[#D8D0C4] p-2" />
                    </label>
                    <button type="button" onClick={() => removeItem(item.variantId)} className="text-xs underline underline-offset-4">{english ? "Remove" : "Retirer"}</button>
                  </div>
                </div>
                <p className="col-span-2 text-right text-sm font-medium sm:col-span-1">{money(item.unitPriceTnd * item.quantity)}</p>
              </article>
            ))}
          </div>
          <aside className="h-fit border border-[#D8D0C4] bg-white p-6">
            <h2 className="text-lg font-semibold">{english ? "Order summary" : "Résumé"}</h2>
            <div className="mt-5 flex justify-between text-sm"><span>{english ? "Subtotal" : "Sous-total"}</span><span>{money(subtotalTnd)}</span></div>
            <p className="mt-3 text-xs leading-5 text-[#191919]/60">{english ? "Delivery is calculated and confirmed at checkout. The final price is checked against live stock." : "Les frais de livraison sont confirmés à la commande. Le stock et le prix sont revérifiés avant validation."}</p>
            <Link href="/commande" className="mt-6 block bg-[#191919] px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.12em] text-white">{english ? "Continue to checkout" : "Passer la commande"}</Link>
            <Link href="/boutique" className="mt-4 block text-center text-sm underline underline-offset-4">{english ? "Continue shopping" : "Continuer les achats"}</Link>
          </aside>
        </div>
      )}
    </>
  );
}
