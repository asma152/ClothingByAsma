import { ProductEditor } from "@/components/admin/ProductEditor";
import { requireAdminPage } from "@/lib/admin";

export default async function NewProductPage() {
  const { supabase } = await requireAdminPage();
  const { data: collections } = await supabase
    .from("collections")
    .select("id, name")
    .order("position");

  return (
    <main className="min-h-screen bg-[#F7F5F0]">
      <ProductEditor collections={collections ?? []} />
    </main>
  );
}
