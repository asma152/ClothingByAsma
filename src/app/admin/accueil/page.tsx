import Link from "next/link";
import { HomepageSettingsForm } from "@/components/admin/HomepageSettingsForm";
import { requireAdminPage } from "@/lib/admin";
import { defaultSiteSettings } from "@/lib/store-data";

export default async function AdminHomepagePage() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
  return (
    <main className="min-h-screen bg-[#F7F5F0] px-5 py-10 text-[#191919] md:px-10">
      <div className="mx-auto max-w-3xl">
        <Link href="/admin" className="text-sm underline">← Tableau de bord</Link>
        <h1 className="mt-8 text-4xl font-semibold">Page d’accueil</h1>
        <p className="mt-3 mb-8 text-sm text-[#191919]/65">Modifie les textes de la vitrine et les frais calculés au checkout.</p>
        <HomepageSettingsForm initial={{ ...defaultSiteSettings, ...data }} />
      </div>
    </main>
  );
}
