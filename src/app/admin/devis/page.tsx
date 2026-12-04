import Image from "next/image";
import Link from "next/link";
import { QuoteStatusSelect } from "@/components/admin/QuoteStatusSelect";
import { requireAdminPage } from "@/lib/admin";

function readDesign(value: unknown) {
  const design = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
  return {
    text: typeof design.text === "string" ? design.text : "",
    placement: typeof design.placement === "string" ? design.placement : "centre",
    basePriceTnd: typeof design.basePriceTnd === "number" && Number.isFinite(design.basePriceTnd) ? design.basePriceTnd : null,
    customizationFeeTnd: typeof design.customizationFeeTnd === "number" && Number.isFinite(design.customizationFeeTnd) ? design.customizationFeeTnd : 10,
    estimatedTotalTnd: typeof design.estimatedTotalTnd === "number" && Number.isFinite(design.estimatedTotalTnd) ? design.estimatedTotalTnd : null,
  };
}

export default async function AdminQuotesPage() {
  const { supabase } = await requireAdminPage();
  const { data: requests } = await supabase.from("quote_requests").select("id, customer_name, phone, email, garment, size, color, design, note, status, created_at, reference_image_path").order("created_at", { ascending: false }).limit(100);
  const requestsWithPhoto = await Promise.all((requests ?? []).map(async (request) => {
    if (!request.reference_image_path) return { ...request, referencePhotoUrl: null };
    const { data } = await supabase.storage.from("quote-references").createSignedUrl(request.reference_image_path, 3600);
    return { ...request, referencePhotoUrl: data?.signedUrl ?? null };
  }));
  return (
    <main className="min-h-screen bg-[#F7F5F0] px-5 py-10 text-[#191919] md:px-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm underline">← Tableau de bord</Link>
        <div className="mt-8 border-b border-[#D8D0C4] pb-5"><p className="text-xs uppercase tracking-[0.18em] text-[#8C3F32]">Atelier · hoodies vierges</p><h1 className="mt-2 font-serif text-4xl sm:text-5xl">Projets de personnalisation</h1><p className="mt-3 max-w-2xl text-base text-[#191919]/65">Chaque fiche est une demande de devis, pas encore une commande confirmée. Ouvre l’inspiration, réponds au client et fais évoluer son statut.</p></div>
        <div className="mt-8 space-y-4">
          {requestsWithPhoto.length ? requestsWithPhoto.map((request) => {
            const design = readDesign(request.design);
            return (
            <article key={request.id} className="border border-[#D8D0C4] bg-white p-5 md:p-7">
              <header className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-[0.14em]">Reçue le {new Date(request.created_at).toLocaleString("fr-TN")}</p><h2 className="mt-2 text-2xl font-semibold">{request.garment}</h2><p className="mt-1 text-base">{request.customer_name} · {request.phone}{request.email ? ` · ${request.email}` : ""}</p></div><QuoteStatusSelect requestId={request.id} initialStatus={request.status} /></header>
              <div className="mt-5 grid gap-3 border-y border-[#D8D0C4] py-4 text-sm sm:grid-cols-3"><p><span className="block text-xs uppercase tracking-wide text-[#191919]/50">Taille</span><strong className="mt-1 block text-base">{request.size || "à définir"}</strong></p><p><span className="block text-xs uppercase tracking-wide text-[#191919]/50">Coloris</span><strong className="mt-1 block text-base">{request.color || "à définir"}</strong></p><p><span className="block text-xs uppercase tracking-wide text-[#191919]/50">Placement</span><strong className="mt-1 block text-base">{design.placement}</strong></p></div>
              <div className="mt-4 grid gap-2 border border-[#D8D0C4] bg-[#F7F5F0] p-4 text-sm sm:grid-cols-3"><p>Hoodie vierge <strong className="block">{design.basePriceTnd === null ? "Prix à confirmer" : `${design.basePriceTnd.toFixed(3)} DT`}</strong></p><p>Personnalisation <strong className="block">+ {design.customizationFeeTnd.toFixed(3)} DT</strong></p><p>Total estimé <strong className="block text-base">{design.estimatedTotalTnd === null ? "À confirmer" : `${design.estimatedTotalTnd.toFixed(3)} DT`}</strong></p></div>
              {design.text && <p className="mt-4 bg-[#F7F5F0] p-4 text-base"><span className="block text-xs uppercase tracking-wide text-[#191919]/50">Texte / idée du visuel</span><span className="mt-1 block">{design.text}</span></p>}
              {request.note && <p className="mt-4 whitespace-pre-wrap text-sm leading-6">{request.note}</p>}
              {request.referencePhotoUrl && <a href={request.referencePhotoUrl} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-4 border border-[#D8D0C4] p-3 transition hover:border-[#26372f]"><Image src={request.referencePhotoUrl} alt={`Inspiration de ${request.customer_name}`} width={140} height={140} unoptimized className="h-28 w-28 object-cover" /><span className="text-sm font-medium underline underline-offset-4">Ouvrir la photo d’inspiration ↗</span></a>}
            </article>
          ); }) : <p className="border border-[#D8D0C4] bg-white p-6 text-sm">Aucun projet pour le moment.</p>}
        </div>
      </div>
    </main>
  );
}
