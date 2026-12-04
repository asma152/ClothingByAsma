import Link from "next/link";
import { InventoryControl } from "@/components/admin/InventoryControl";
import { ProductDeleteButton } from "@/components/admin/ProductDeleteButton";
import { requireAdminPage } from "@/lib/admin";
import { LOW_STOCK_THRESHOLD } from "@/lib/inventory";

export default async function AdminProductsPage() {
  const { supabase } = await requireAdminPage();
  const { data: products } = await supabase
    .from("products")
    .select("id, name, slug, price_tnd, is_published, updated_at")
    .order("updated_at", { ascending: false });
  const productIds = (products ?? []).map((product) => product.id);
  const { data: variants } = productIds.length
    ? await supabase.from("product_variants").select("id, product_id, size, color, stock").in("product_id", productIds).order("color").order("size")
    : { data: [] };
  const { data: stockHistory, error: stockHistoryError } = await supabase
    .from("product_variant_stock_history")
    .select("id, variant_id, product_name, size, color, old_stock, new_stock, change_type, changed_by, changed_at")
    .order("changed_at", { ascending: false })
    .limit(100);
  const lowStockVariants = (variants ?? []).filter((variant) => variant.stock <= LOW_STOCK_THRESHOLD);
  const lowStockGroups = new Map<string, { productName: string; color: string; variants: typeof lowStockVariants }>();
  for (const variant of lowStockVariants) {
    const productName = products?.find((product) => product.id === variant.product_id)?.name ?? "Produit";
    const key = `${variant.product_id}:${variant.color}`;
    const group = lowStockGroups.get(key);
    if (group) group.variants.push(variant);
    else lowStockGroups.set(key, { productName, color: variant.color, variants: [variant] });
  }
  const sortedLowStockGroups = [...lowStockGroups.values()].sort((a, b) =>
    a.productName.localeCompare(b.productName, "fr") || a.color.localeCompare(b.color, "fr"),
  );
  const historyLabels = { baseline: "Stock de départ enregistré", created: "Variante créée", updated: "Stock modifié", deleted: "Variante supprimée" };

  return (
    <main className="min-h-screen bg-[#F7F5F0] px-5 py-10 text-[#191919] md:px-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm underline">← Tableau de bord</Link>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs uppercase tracking-[0.25em]">CLOTHING BY ASMA</p><h1 className="mt-3 text-4xl font-semibold">Produits</h1></div>
          <Link href="/admin/produits/nouveau" className="bg-[#191919] px-5 py-3 text-sm text-white">+ Ajouter un hoodie</Link>
        </div>
        {lowStockVariants.length > 0 && <section aria-label="Alertes de stock bas" className="mt-6 border border-[#8C3F32]/30 bg-[#fff8f4] p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#8C3F32] text-sm font-bold text-white">!</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold text-[#8C3F32]">Stocks à surveiller</h2><span className="rounded-full bg-[#8C3F32]/10 px-2.5 py-1 text-xs font-semibold text-[#8C3F32]">{lowStockVariants.length} variantes</span></div>
              <p className="mt-1 text-sm text-[#191919]/65">Seuil d’alerte : {LOW_STOCK_THRESHOLD} unités ou moins. Les variantes sont regroupées par produit et coloris.</p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{sortedLowStockGroups.map((group) => <article key={`${group.productName}-${group.color}`} className="border border-[#D8D0C4] bg-white p-4">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8D0C4] pb-3"><h3 className="font-semibold leading-5">{group.productName}</h3><span className="inline-flex items-center gap-1.5 text-xs text-[#191919]/60"><span className="h-2 w-2 rounded-full border border-[#191919]/25" />{group.color}</span></header>
            <ul className="mt-2 divide-y divide-[#D8D0C4]/70">{[...group.variants].sort((a, b) => a.stock - b.stock || a.size.localeCompare(b.size, "fr")).map((variant) => <li key={variant.id} className="flex items-center justify-between gap-3 py-2.5">
              <span className="text-sm">Taille <strong>{variant.size}</strong></span>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${variant.stock === 0 ? "bg-[#8C3F32]/10 text-[#8C3F32]" : "bg-[#F1E8D8] text-[#71521A]"}`}>{variant.stock === 0 ? "Épuisé" : `${variant.stock} restant${variant.stock > 1 ? "s" : ""}`}</span>
              <a href={`#stock-${variant.id}`} className="shrink-0 text-xs font-medium text-[#26372f] underline underline-offset-4">Gérer</a>
            </li>)}</ul>
          </article>)}</div>
        </section>}
        <div className="mt-8 space-y-3">
          {products?.length ? products.map((product) => (
            <article key={product.id} className="flex flex-wrap items-center justify-between gap-4 border border-[#D8D0C4] bg-white p-5">
              <div><h2 className="font-semibold">{product.name}</h2><p className="mt-1 text-xs text-[#191919]/60">{product.slug} · {product.price_tnd == null ? "Prix non défini" : `${Number(product.price_tnd).toFixed(3)} DT`}</p><div className="mt-4 grid gap-3">{(variants ?? []).filter((variant) => variant.product_id === product.id).map((variant) => <div key={variant.id} id={`stock-${variant.id}`} className="scroll-mt-24 flex flex-wrap items-center gap-3 border-t border-[#D8D0C4] pt-3"><span className="w-36 text-sm">{variant.color} · {variant.size}</span><InventoryControl variantId={variant.id} initialStock={variant.stock} />{variant.stock <= LOW_STOCK_THRESHOLD && <span className="text-xs font-medium text-[#8C3F32]">À réapprovisionner</span>}</div>)}</div></div>
              <div className="flex flex-wrap items-center gap-3"><span className="text-sm">{product.is_published ? "Publié" : "Brouillon"}</span><Link href={`/admin/produits/${product.id}/modifier`} className="min-h-11 border border-[#191919] px-4 py-2 text-base">Modifier</Link><ProductDeleteButton productId={product.id} productName={product.name} /></div>
            </article>
          )) : <p className="border border-[#D8D0C4] bg-white p-6 text-sm">Aucun produit pour le moment.</p>}
        </div>
        <section className="mt-12 border-t border-[#D8D0C4] pt-8"><p className="text-xs uppercase tracking-[0.16em] text-[#8C3F32]">Traçabilité</p><h2 className="mt-2 font-serif text-3xl">Derniers mouvements de stock</h2>{stockHistory?.length ? <div className="mt-4 overflow-x-auto border border-[#D8D0C4] bg-white"><table className="w-full min-w-[720px] text-left text-sm"><thead><tr className="border-b border-[#D8D0C4] text-xs uppercase tracking-wide text-[#191919]/55"><th className="p-3 font-medium">Date</th><th className="p-3 font-medium">Produit / variante</th><th className="p-3 font-medium">Mouvement</th><th className="p-3 font-medium">Avant</th><th className="p-3 font-medium">Après</th><th className="p-3 font-medium">Origine</th></tr></thead><tbody>{stockHistory.map((event) => <tr key={event.id} className="border-b border-[#D8D0C4]/70"><td className="p-3">{new Date(event.changed_at).toLocaleString("fr-TN")}</td><td className="p-3">{event.product_name} · {event.color} · {event.size}</td><td className="p-3">{historyLabels[event.change_type as keyof typeof historyLabels] ?? event.change_type}</td><td className="p-3">{event.old_stock ?? "—"}</td><td className="p-3">{event.new_stock ?? "—"}</td><td className="p-3">{event.changed_by ? "Administration" : "Commande / système"}</td></tr>)}</tbody></table></div> : <p className="mt-3 border border-[#D8D0C4] bg-white p-5 text-sm text-[#191919]/65">{stockHistoryError ? "Applique la dernière migration Supabase pour activer l’historique du stock." : "Aucun mouvement enregistré pour le moment."}</p>}</section>
      </div>
    </main>
  );
}
