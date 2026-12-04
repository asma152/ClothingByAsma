import Link from "next/link";
import { Suspense } from "react";
import { AdminSignOut } from "@/components/admin/AdminSignOut";
import { requireAdminPage } from "@/lib/admin";
import { LOW_STOCK_THRESHOLD } from "@/lib/inventory";

const taskGroups = [
  {
    title: "Gérer les ventes",
    description: "Traiter les commandes et faire avancer chaque livraison.",
    tasks: [
      { href: "/admin/commandes#new-orders", title: "Commandes", detail: "Nouvelles commandes, filtres et statuts." },
      { href: "/admin/commandes#history", title: "Suivi et historique", detail: "Retrouver les commandes et leurs étapes." },
      { href: "/admin/ventes", title: "Ventes et statistiques", detail: "Chiffre d’affaires, périodes et meilleures ventes." },
    ],
  },
  {
    title: "Gérer les produits",
    description: "Organiser le catalogue et suivre les stocks réels.",
    tasks: [
      { href: "/admin/produits", title: "Produits et stocks", detail: "Modifier les fiches, variantes, photos et quantités." },
      { href: "/admin/collections", title: "Collections", detail: "Créer et organiser les collections." },
      { href: "/admin/devis", title: "Personnalisations", detail: "Répondre aux demandes et suivre leur avancement." },
      { href: "/admin/messages", title: "Messages & réclamations", detail: "Lire les demandes des clientes et suivre leur traitement." },
    ],
  },
  {
    title: "Gérer la vitrine",
    description: "Mettre à jour ce que les clientes voient sur le site.",
    tasks: [
      { href: "/admin/accueil", title: "Accueil et livraison", detail: "Modifier les textes et confirmer les frais de livraison." },
      { href: "/boutique", title: "Voir la boutique", detail: "Ouvrir le site comme une cliente." },
    ],
  },
];

const orderStages = [
  { key: "new", label: "À traiter" },
  { key: "confirmed", label: "Confirmées" },
  { key: "preparing", label: "En préparation" },
  { key: "shipped", label: "En livraison" },
  { key: "delivered", label: "Livrées" },
  { key: "cancelled", label: "Annulées" },
] as const;

const quoteStages = [
  { key: "new", label: "Nouvelle" },
  { key: "contacted", label: "Contactée" },
  { key: "quoted", label: "Devis envoyé" },
  { key: "closed", label: "Terminée" },
] as const;

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminDashboardFallback />}>
      <AdminDashboardContent />
    </Suspense>
  );
}

async function AdminDashboardContent() {
  const { user, supabase } = await requireAdminPage();
  const orderCounts = await Promise.all(orderStages.map(({ key }) =>
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", key),
  ));
  const quoteCounts = await Promise.all(quoteStages.map(({ key }) =>
    supabase.from("quote_requests").select("id", { count: "exact", head: true }).eq("status", key),
  ));
  const [{ data: products }, { data: images }, { data: variants }, { count: collectionCount }, { data: settings }, { count: newMessageCount }] = await Promise.all([
    supabase.from("products").select("id, is_published, price_tnd"),
    supabase.from("product_images").select("product_id"),
    supabase.from("product_variants").select("product_id, stock"),
    supabase.from("collections").select("id", { count: "exact", head: true }),
    supabase.from("site_settings").select("delivery_fee_confirmed").eq("id", 1).maybeSingle(),
    supabase.from("customer_messages").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);

  const imageProductIds = new Set((images ?? []).map((image) => image.product_id));
  const variantsByProduct = new Map<string, boolean>();
  (variants ?? []).forEach((variant) => {
    variantsByProduct.set(variant.product_id, (variantsByProduct.get(variant.product_id) ?? false) || variant.stock > 0);
  });
  const totalProducts = products?.length ?? 0;
  const sellableProducts = (products ?? []).filter((product) =>
    product.is_published && product.price_tnd !== null && imageProductIds.has(product.id) && variantsByProduct.get(product.id) === true,
  ).length;
  const lowStockCount = (variants ?? []).filter((variant) => variant.stock <= LOW_STOCK_THRESHOLD).length;
  const orderTotals = Object.fromEntries(orderStages.map((stage, index) => [stage.key, orderCounts[index]?.count ?? 0])) as Record<(typeof orderStages)[number]["key"], number>;
  const quoteTotals = Object.fromEntries(quoteStages.map((stage, index) => [stage.key, quoteCounts[index]?.count ?? 0])) as Record<(typeof quoteStages)[number]["key"], number>;
  const totalOrders = Object.values(orderTotals).reduce((sum, count) => sum + count, 0);
  const totalQuotes = Object.values(quoteTotals).reduce((sum, count) => sum + count, 0);
  const totalVariants = variants?.length ?? 0;
  const availableVariants = (variants ?? []).filter((variant) => variant.stock > 0).length;
  const readyPercent = totalProducts ? Math.round((sellableProducts / totalProducts) * 100) : 0;
  const deliveryConfirmed = settings?.delivery_fee_confirmed ?? false;

  return (
    <main className="min-h-screen bg-[#f2f0e9] px-5 py-7 text-[#191919] md:px-10 md:py-10">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-5 border-b border-[#191919]/15 pb-6">
          <Link href="/admin" className="font-serif text-base font-semibold leading-tight tracking-tight">CLOTHING<br />BY ASMA<span className="text-[#8C3F32]">.</span></Link>
          <div className="flex items-center gap-4"><p className="hidden text-sm text-[#191919]/60 sm:block">Connecté : {user.email}</p><AdminSignOut /></div>
        </header>

        <section className="relative mt-8 overflow-hidden bg-[#26372f] px-6 py-8 text-[#f7f5f0] sm:px-10 sm:py-12">
          <span aria-hidden="true" className="absolute -right-10 -top-24 font-serif text-[17rem] leading-none text-white/[0.04]">ت</span>
          <div className="relative max-w-3xl"><p className="text-xs uppercase tracking-[0.22em] text-[#d7a28e]">ESPACE ADMINISTRATEUR · CLOTHING BY ASMA</p><h1 className="mt-4 font-serif text-4xl leading-tight sm:text-6xl">Centre de pilotage</h1><p className="mt-4 max-w-xl text-base leading-7 text-white/70">Retrouve les tâches à faire, l’avancement des commandes et la préparation de la boutique.</p></div>
          <Link href="/admin/commandes#new-orders" className="relative mt-7 inline-flex min-h-12 items-center gap-3 bg-[#f7f5f0] px-5 text-sm font-semibold text-[#26372f] transition hover:bg-[#d7a28e]">Ouvrir les commandes {orderTotals.new > 0 && <span className="rounded-full bg-[#8C3F32] px-2.5 py-1 text-white">{orderTotals.new}</span>}<span aria-hidden="true">↗</span></Link>
        </section>

        <section aria-label="Résumé de la boutique" className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Link href="/admin/commandes#new-orders" className="group border border-[#D8D0C4] bg-white p-5 transition hover:border-[#26372f]"><p className="text-sm text-[#191919]/60">Commandes à traiter</p><p className="mt-2 font-serif text-4xl">{orderTotals.new}</p><p className="mt-3 text-sm text-[#26372f] group-hover:underline">Voir les nouvelles ↗</p></Link>
          <Link href="/admin/produits" className="group border border-[#D8D0C4] bg-white p-5 transition hover:border-[#26372f]"><p className="text-sm text-[#191919]/60">Produits prêts à vendre</p><p className="mt-2 font-serif text-4xl">{sellableProducts}<span className="ml-2 text-xl text-[#191919]/40">/ {totalProducts}</span></p><p className="mt-3 text-sm text-[#26372f] group-hover:underline">Compléter le catalogue ↗</p></Link>
          <Link href="/admin/devis" className="group border border-[#D8D0C4] bg-white p-5 transition hover:border-[#26372f]"><p className="text-sm text-[#191919]/60">Demandes à suivre</p><p className="mt-2 font-serif text-4xl">{quoteTotals.new}</p><p className="mt-3 text-sm text-[#26372f] group-hover:underline">Ouvrir les personnalisations ↗</p></Link>
          <Link href="/admin/messages" className={`group border p-5 transition hover:border-[#26372f] ${(newMessageCount ?? 0) > 0 ? "border-[#8C3F32]/40 bg-[#fff8f4]" : "border-[#D8D0C4] bg-white"}`}><p className="text-sm text-[#191919]/60">Messages & réclamations</p><p className="mt-2 font-serif text-4xl">{newMessageCount ?? 0}</p><p className="mt-3 text-sm text-[#26372f] group-hover:underline">Ouvrir la boîte de réception →</p></Link>
          <Link href="/admin/produits" className={`group border p-5 transition hover:border-[#26372f] ${lowStockCount > 0 ? "border-[#8C3F32]/40 bg-[#fff8f4]" : "border-[#D8D0C4] bg-white"}`}><p className="text-sm text-[#191919]/60">Stocks faibles ou épuisés</p><p className="mt-2 font-serif text-4xl">{lowStockCount}</p><p className="mt-3 text-sm text-[#8C3F32] group-hover:underline">Seuil d’alerte : {LOW_STOCK_THRESHOLD} · Vérifier →</p></Link>
        </section>

        <section className="mt-10 grid gap-4 xl:grid-cols-2">
          <article className="border border-[#D8D0C4] bg-white p-5 sm:p-7">
            <div className="flex items-end justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.18em] text-[#8C3F32]">Suivi des ventes</p><h2 className="mt-2 font-serif text-3xl">Commandes · {totalOrders}</h2></div><Link href="/admin/commandes" className="text-sm underline underline-offset-4">Tout voir</Link></div>
            {totalOrders ? <div className="mt-6 space-y-4">{orderStages.map(({ key, label }) => <div key={key}><div className="mb-1 flex justify-between gap-3 text-sm"><span>{label}</span><strong>{orderTotals[key]}</strong></div><div className="h-2 bg-[#eeeae3]"><div className={`h-full ${key === "cancelled" ? "bg-[#8C3F32]" : "bg-[#26372f]"}`} style={{ width: `${(orderTotals[key] / totalOrders) * 100}%` }} /></div></div>)}</div> : <p className="mt-5 text-sm text-[#191919]/60">Les nouvelles commandes apparaîtront ici.</p>}
          </article>
          <article className="border border-[#D8D0C4] bg-white p-5 sm:p-7">
            <div className="flex items-end justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.18em] text-[#8C3F32]">Atelier</p><h2 className="mt-2 font-serif text-3xl">Personnalisations · {totalQuotes}</h2></div><Link href="/admin/devis" className="text-sm underline underline-offset-4">Tout voir</Link></div>
            {totalQuotes ? <div className="mt-6 space-y-4">{quoteStages.map(({ key, label }) => <div key={key}><div className="mb-1 flex justify-between gap-3 text-sm"><span>{label}</span><strong>{quoteTotals[key]}</strong></div><div className="h-2 bg-[#eeeae3]"><div className="h-full bg-[#8C3F32]" style={{ width: `${(quoteTotals[key] / totalQuotes) * 100}%` }} /></div></div>)}</div> : <p className="mt-5 text-sm text-[#191919]/60">Les demandes de personnalisation apparaîtront ici.</p>}
          </article>
        </section>

        <section className="mt-10 border border-[#D8D0C4] bg-[#e7e2d8] p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs uppercase tracking-[0.18em] text-[#8C3F32]">Avant l’ouverture</p><h2 className="mt-2 font-serif text-3xl">Préparation de la boutique</h2><p className="mt-2 max-w-2xl text-sm text-[#191919]/65">La progression se met à jour avec les produits et réglages enregistrés. Une pièce est prête lorsqu’elle est publiée, tarifée, illustrée et disponible en stock.</p></div><p className="font-serif text-4xl">{readyPercent}%</p></div>
          <div className="mt-5 h-2 bg-white"><div className="h-full bg-[#26372f] transition-all" style={{ width: `${readyPercent}%` }} /></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <ReadinessCard title="Produits prêts" value={`${sellableProducts} / ${totalProducts}`} ready={totalProducts > 0 && sellableProducts === totalProducts} href="/admin/produits" detail="Photo, prix, variante avec stock et publication" />
            <ReadinessCard title="Collections" value={String(collectionCount ?? 0)} ready={(collectionCount ?? 0) > 0} href="/admin/collections" detail="Collections organisées pour la boutique" />
            <ReadinessCard title="Livraison" value={deliveryConfirmed ? "Confirmée" : "À confirmer"} ready={deliveryConfirmed} href="/admin/accueil" detail="Frais vérifiés dans les réglages" />
            <ReadinessCard title="Stocks disponibles" value={`${availableVariants} / ${totalVariants}`} ready={availableVariants > 0} href="/admin/produits" detail="Variantes avec une quantité positive enregistrée" />
          </div>
        </section>

        <section className="mt-10"><div className="mb-5"><p className="text-xs uppercase tracking-[0.18em] text-[#8C3F32]">Actions et réglages</p><h2 className="mt-2 font-serif text-3xl sm:text-4xl">Choisis une tâche</h2></div>
          <div className="space-y-5">{taskGroups.map((group) => <section key={group.title}><div className="mb-3"><h3 className="font-serif text-2xl">{group.title}</h3><p className="mt-1 text-sm text-[#191919]/60">{group.description}</p></div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{group.tasks.map((task) => <Link key={task.href} href={task.href} className="group flex min-h-36 items-start justify-between gap-4 border border-[#D8D0C4] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#26372f] hover:shadow-md"><span><span className="block font-serif text-2xl">{task.title}</span><span className="mt-2 block text-sm leading-6 text-[#191919]/65">{task.detail}</span></span><span aria-hidden="true" className="mt-1 text-lg transition group-hover:translate-x-1">↗</span></Link>)}</div></section>)}</div>
        </section>
        <footer className="mt-10 border-t border-[#191919]/15 py-5 text-sm text-[#191919]/60">Ton style, à ta façon. <span className="mx-2 text-[#8C3F32]">·</span> Fait avec rou7 tounsi.</footer>
      </div>
    </main>
  );
}

function AdminDashboardFallback() {
  return (
    <main
      aria-busy="true"
      className="min-h-screen bg-[#f2f0e9] px-5 py-7 text-[#191919] md:px-10 md:py-10"
    >
      <div className="mx-auto max-w-7xl">
        <p role="status" className="text-sm text-[#191919]/60">
          Chargement du tableau de bord…
        </p>
      </div>
    </main>
  );
}

function ReadinessCard({ title, value, ready, href, detail }: { title: string; value: string; ready: boolean; href: string; detail: string }) {
  return <Link href={href} className="border border-[#D8D0C4] bg-white p-4 transition hover:border-[#26372f]"><span className="flex items-center justify-between gap-2"><span className="text-sm font-semibold">{title}</span><span className={`text-xs font-medium ${ready ? "text-[#26372f]" : "text-[#8C3F32]"}`}>{ready ? "Prêt" : "À compléter"}</span></span><strong className="mt-3 block font-serif text-2xl">{value}</strong><span className="mt-2 block text-xs leading-5 text-[#191919]/60">{detail}</span></Link>;
}
