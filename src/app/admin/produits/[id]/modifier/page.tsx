import { notFound } from "next/navigation";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { requireAdminPage } from "@/lib/admin";

type PageProps = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: PageProps) {
  const { supabase } = await requireAdminPage();
  const { id } = await params;
  const [{ data: product }, { data: variants }, { data: images }, { data: collections }] = await Promise.all([
    supabase.from("products").select("id, name, slug, description, description_en, price_tnd, collection_id, is_customizable, is_published").eq("id", id).maybeSingle(),
    supabase.from("product_variants").select("id, size, color, stock, price_tnd").eq("product_id", id).order("size"),
    supabase.from("product_images").select("*").eq("product_id", id).order("position"),
    supabase.from("collections").select("id, name").order("position"),
  ]);
  if (!product) notFound();

  return (
    <main className="min-h-screen bg-[#F7F5F0]">
      <ProductEditor
        product={{
          ...product,
          variants: (variants ?? []).map((variant) => ({
            id: variant.id,
            size: variant.size,
            color: variant.color,
            stock: variant.stock,
            priceTnd: variant.price_tnd,
          })),
          images: images ?? [],
        }}
        collections={collections ?? []}
      />
    </main>
  );
}
