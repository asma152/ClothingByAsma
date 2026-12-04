import Link from "next/link";
import { CollectionManager } from "@/components/admin/CollectionManager";
import { requireAdminPage } from "@/lib/admin";

export default async function AdminCollectionsPage() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase.from("collections").select("id, name, note, name_en, note_en, position, is_published").order("position");
  return (
    <main className="min-h-screen bg-[#F7F5F0] px-5 py-10 text-[#191919] md:px-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm underline">← Tableau de bord</Link>
        <h1 className="mt-8 text-4xl font-semibold">Collections</h1>
        <p className="mt-3 mb-8 text-sm text-[#191919]/65">Ces collections alimentent les catégories de la page d’accueil.</p>
        <CollectionManager initialCollections={data ?? []} />
      </div>
    </main>
  );
}
