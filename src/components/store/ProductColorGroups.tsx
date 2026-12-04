import { StoreProductCard } from "@/components/store/StoreProductCard";
import type { CatalogProduct } from "@/lib/catalog";
import type { Locale } from "@/lib/locale";

type ColorProduct = { product: CatalogProduct; color: string };

function colorRank(color: string) {
  const value = color.toLocaleLowerCase();
  if (/blanc|white|cream|cr[eè]me|écru|ecru/.test(value)) return 0;
  if (/vert|green|olive/.test(value)) return 1;
  if (/marron|brown|chocolat/.test(value)) return 2;
  return 3;
}

function colorSwatch(color: string) {
  const value = color.toLocaleLowerCase();
  if (/blanc|white|cream|cr[eè]me|écru|ecru/.test(value)) return "#eee9df";
  if (/vert|green|olive/.test(value)) return "#63745a";
  if (/marron|brown|chocolat/.test(value)) return "#765844";
  if (/noir|black|k7al/.test(value)) return "#202020";
  if (/gris|gray|grey/.test(value)) return "#929292";
  if (/bleu|blue/.test(value)) return "#58768f";
  if (/rouge|red|bordeaux/.test(value)) return "#8c3f42";
  return "#d8d0c4";
}

export function ProductColorGroups({ products, locale }: { products: CatalogProduct[]; locale: Locale }) {
  const groups = new Map<string, ColorProduct[]>();

  for (const product of products) {
    const colors = new Set([
      ...product.variants.map((variant) => variant.color.trim()).filter(Boolean),
      ...product.images.map((image) => image.color?.trim() ?? "").filter(Boolean),
    ]);
    const productColors = colors.size ? [...colors] : [locale === "fr" ? "Couleur à confirmer" : "Color to confirm"];

    for (const color of productColors) {
      groups.set(color, [...(groups.get(color) ?? []), { product, color }]);
    }
  }

  const sortedGroups = [...groups.entries()].sort(([first], [second]) => {
    const rankDifference = colorRank(first) - colorRank(second);
    return rankDifference || first.localeCompare(second, locale);
  });

  return (
    <div className="space-y-9 sm:space-y-10">
      {sortedGroups.map(([color, entries]) => (
        <section key={color} aria-label={color}>
          <h3 className="mb-4 flex items-center gap-3 font-serif text-xl sm:mb-5 sm:text-2xl">
            <span aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full border border-black/15" style={{ backgroundColor: colorSwatch(color) }} />
            {color}
          </h3>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4">
            {entries.map(({ product, color: productColor }, index) => (
              <StoreProductCard key={`${product.id}-${productColor}`} product={product} locale={locale} index={index} initialColor={productColor} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
