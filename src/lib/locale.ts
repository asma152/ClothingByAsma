import { cookies } from "next/headers";

export type Locale = "fr" | "en";

export const translations = {
  fr: {
    home: "Accueil",
    collection: "Collection",
    cart: "Panier",
    custom: "Personnalisation",
    addToCart: "Ajouter au panier",
    checkout: "Commander",
    continueShopping: "Continuer mes achats",
    size: "Taille",
    color: "Couleur",
    quantity: "Quantité",
    outOfStock: "Rupture de stock",
    delivery: "Livraison",
    cashOnDelivery: "Paiement à la livraison",
    requestQuote: "Demander un devis",
  },
  en: {
    home: "Home",
    collection: "Collection",
    cart: "Cart",
    custom: "Customization",
    addToCart: "Add to cart",
    checkout: "Checkout",
    continueShopping: "Continue shopping",
    size: "Size",
    color: "Color",
    quantity: "Quantity",
    outOfStock: "Out of stock",
    delivery: "Delivery",
    cashOnDelivery: "Cash on delivery",
    requestQuote: "Request a quote",
  },
} as const;

export async function getLocale(): Promise<Locale> {
  const locale = (await cookies()).get("cba-locale")?.value;
  return locale === "en" ? "en" : "fr";
}

export function getDictionary(locale: Locale) {
  return translations[locale];
}
