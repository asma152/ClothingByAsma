"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { useCart } from "@/components/store/CartProvider";
import type { Locale } from "@/lib/locale";

const governorates = [
  "Ariana", "Béja", "Ben Arous", "Bizerte", "Gabès", "Gafsa", "Jendouba", "Kairouan", "Kasserine", "Kébili", "Le Kef", "Mahdia", "La Manouba", "Médenine", "Monastir", "Nabeul", "Sfax", "Sidi Bouzid", "Siliana", "Sousse", "Tataouine", "Tozeur", "Tunis", "Zaghouan",
];

function money(value: number) { return `${value.toFixed(3)} DT`; }

export function CheckoutForm({ locale, deliveryFee, deliveryFeeConfirmed, onlinePaymentEnabled }: { locale: Locale; deliveryFee: number; deliveryFeeConfirmed: boolean; onlinePaymentEnabled: boolean }) {
  const router = useRouter();
  const { items, ready, subtotalTnd, clearCart } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash_on_delivery" | "konnect">("cash_on_delivery");
  const idempotencyKey = useRef<string | null>(null);
  const english = locale === "en";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items.length) return;
    const formElement = event.currentTarget;
    const requestKey = idempotencyKey.current ?? crypto.randomUUID();
    idempotencyKey.current = requestKey;
    setBusy(true); setError("");
    const form = new FormData(formElement);
    try {
      const response = await fetch("/api/orders", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: requestKey,
          paymentMethod,
          customer: {
            name: form.get("name"), phone: form.get("phone"), email: form.get("email"),
            governorate: form.get("governorate"), address: form.get("address"), note: form.get("note"),
          },
          items: items.map((item) => ({ variantId: item.variantId, quantity: item.quantity })),
        }),
      });
      const result = await response.json() as { order?: { reference?: string; total_tnd?: number }; paymentUrl?: string; paymentComplete?: boolean; error?: string };
      if (!response.ok || !result.order?.reference) {
        idempotencyKey.current = null;
        const errorText = result.error ?? "";
        setError(english
          ? errorText.includes("épuisé") ? "An item just sold out. Refresh your cart and try again."
            : errorText.includes("frais de livraison") ? "The shop has not confirmed its delivery fee yet."
              : "We could not place your order. Check your details and try again."
          : errorText || "La commande n’a pas pu être validée.");
        return;
      }
      const total = typeof result.order.total_tnd === "number" ? result.order.total_tnd : subtotalTnd + deliveryFee;
      if (paymentMethod === "konnect") {
        const confirmationUrl = `/commande/confirmation?reference=${encodeURIComponent(result.order.reference)}&total=${encodeURIComponent(total.toFixed(3))}&method=konnect`;
        if (result.paymentComplete) {
          clearCart();
          idempotencyKey.current = null;
          router.push(confirmationUrl);
          return;
        }
        if (!result.paymentUrl) {
          setError(english ? "The payment link is unavailable. Contact the shop with your order reference." : "Le lien de paiement est indisponible. Contacte la boutique avec ta référence.");
          return;
        }
        clearCart();
        idempotencyKey.current = null;
        window.location.assign(result.paymentUrl);
        return;
      }
      clearCart();
      idempotencyKey.current = null;
      router.push(`/commande/confirmation?reference=${encodeURIComponent(result.order.reference)}&total=${encodeURIComponent(total.toFixed(3))}`);
    } catch {
      setError(english ? "Connection failed. Please try again." : "Connexion impossible. Réessaie.");
    } finally { setBusy(false); }
  }

  if (!ready) return <p className="mt-8 text-sm">{english ? "Loading cart…" : "Chargement du panier…"}</p>;
  if (!items.length) return <div className="mt-8 border border-[#D8D0C4] bg-white p-6"><p>{english ? "Your cart is empty." : "Ton panier est vide."}</p><Link href="/boutique" className="mt-4 inline-block underline">{english ? "Browse the shop" : "Voir la boutique"}</Link></div>;

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
      <form onSubmit={submit} className="space-y-5 border border-[#D8D0C4] bg-white p-5 md:p-8">
        <h2 className="text-xl font-semibold">{english ? "Delivery details" : "Coordonnées de livraison"}</h2>
        <label className="block text-sm">{english ? "Full name" : "Nom complet"}<input name="name" autoComplete="name" minLength={2} maxLength={100} required className="mt-2 w-full border border-[#D8D0C4] p-3" /></label>
        <label className="block text-sm">{english ? "Phone" : "Téléphone"}<input name="phone" type="tel" autoComplete="tel" pattern="[+0-9 ()-]{8,20}" required className="mt-2 w-full border border-[#D8D0C4] p-3" /></label>
        <label className="block text-sm">Email <span className="text-[#191919]/50">({english ? "optional" : "facultatif"})</span><input name="email" type="email" autoComplete="email" maxLength={254} className="mt-2 w-full border border-[#D8D0C4] p-3" /></label>
        <label className="block text-sm">{english ? "Governorate" : "Gouvernorat"}<select name="governorate" required defaultValue="" className="mt-2 w-full border border-[#D8D0C4] bg-white p-3"><option value="" disabled>{english ? "Choose a governorate" : "Choisis un gouvernorat"}</option>{governorates.map((governorate) => <option key={governorate}>{governorate}</option>)}</select></label>
        <label className="block text-sm">{english ? "Full address" : "Adresse complète"}<textarea name="address" autoComplete="street-address" minLength={5} maxLength={500} rows={3} required className="mt-2 w-full border border-[#D8D0C4] p-3" /></label>
        <label className="block text-sm">{english ? "Delivery note" : "Note pour la livraison"}<textarea name="note" maxLength={1000} rows={2} className="mt-2 w-full border border-[#D8D0C4] p-3" /></label>
        <fieldset className="space-y-3">
          <legend className="mb-2 text-sm font-medium">{english ? "Payment method" : "Mode de paiement"}</legend>
          <label className={`flex cursor-pointer gap-3 border p-4 ${paymentMethod === "cash_on_delivery" ? "border-[#191919] bg-[#F5F2ED]" : "border-[#D8D0C4]"}`}>
            <input type="radio" name="paymentMethod" value="cash_on_delivery" checked={paymentMethod === "cash_on_delivery"} onChange={() => { setPaymentMethod("cash_on_delivery"); idempotencyKey.current = null; }} />
            <span><span className="block text-sm font-medium">{english ? "Cash on delivery" : "Paiement à la livraison"}</span><span className="mt-1 block text-xs text-[#191919]/65">{english ? "Pay in cash when your order arrives." : "Règle en espèces à la réception de ta commande."}</span></span>
          </label>
          {onlinePaymentEnabled && <label className={`flex cursor-pointer gap-3 border p-4 ${paymentMethod === "konnect" ? "border-[#191919] bg-[#F5F2ED]" : "border-[#D8D0C4]"}`}>
            <input type="radio" name="paymentMethod" value="konnect" checked={paymentMethod === "konnect"} onChange={() => { setPaymentMethod("konnect"); idempotencyKey.current = null; }} />
            <span><span className="block text-sm font-medium">{english ? "Online payment" : "Paiement en ligne"}</span><span className="mt-1 block text-xs text-[#191919]/65">{english ? "Pay with the methods enabled on Konnect, such as bank cards, e-DINAR and wallets." : "Paie via Konnect par carte bancaire, e-DINAR ou wallet (D17 si disponible sur le compte marchand)."}</span></span>
          </label>}
        </fieldset>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        {!deliveryFeeConfirmed && <p role="status" className="text-sm text-[#A34030]">{english ? "The shop has not confirmed its delivery fee yet." : "La boutique n’a pas encore confirmé ses frais de livraison."}</p>}
        <p className="text-xs leading-5 text-[#191919]/60">{english ? <>By ordering, you accept the <Link href="/livraison-retours" className="underline underline-offset-2">delivery and returns policy</Link>.</> : <>En commandant, tu acceptes les <Link href="/livraison-retours" className="underline underline-offset-2">conditions de livraison et de retour</Link>.</>}</p>
        <button disabled={busy || !deliveryFeeConfirmed} className="w-full bg-[#191919] p-4 text-xs font-semibold uppercase tracking-[0.12em] text-white disabled:opacity-50">{busy ? (paymentMethod === "konnect" ? (english ? "Opening payment…" : "Ouverture du paiement…") : (english ? "Placing order…" : "Validation…")) : (paymentMethod === "konnect" ? (english ? "Continue to payment" : "Continuer vers le paiement") : (english ? "Confirm order" : "Confirmer la commande"))}</button>
      </form>

      <aside className="h-fit border border-[#D8D0C4] bg-white p-6">
        <h2 className="text-lg font-semibold">{english ? "Summary" : "Résumé"}</h2>
        {items.map((item) => <div key={item.variantId} className="mt-4 flex justify-between gap-3 text-sm"><span>{item.quantity} × {item.name} <span className="text-xs text-[#191919]/55">{item.size}, {item.color}</span></span><span className="shrink-0">{money(item.unitPriceTnd * item.quantity)}</span></div>)}
        <div className="mt-5 space-y-3 border-t border-[#D8D0C4] pt-4 text-sm"><div className="flex justify-between"><span>{english ? "Subtotal" : "Sous-total"}</span><span>{money(subtotalTnd)}</span></div><div className="flex justify-between"><span>{english ? "Delivery" : "Livraison"}</span><span>{deliveryFeeConfirmed ? (deliveryFee === 0 ? (english ? "Free" : "Gratuite") : money(deliveryFee)) : (english ? "To be confirmed" : "À confirmer")}</span></div><div className="flex justify-between border-t border-[#D8D0C4] pt-3 font-semibold"><span>Total</span><span>{deliveryFeeConfirmed ? money(subtotalTnd + deliveryFee) : (english ? "Pending" : "À confirmer")}</span></div></div>
        <p className="mt-4 text-xs leading-5 text-[#191919]/55">{english ? "Price and stock are checked again before the order is saved." : "Le prix et le stock sont revérifiés avant l’enregistrement de la commande."}</p>
      </aside>
    </div>
  );
}
