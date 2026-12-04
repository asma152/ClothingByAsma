import { createSupabaseServerClient } from "@/lib/supabase-server";

export type CatalogImage = {
  id: string;
  image_url: string | null;
  url?: string | null;
  public_url?: string | null;
  alt_text: string | null;
  position: number;
  color?: string | null;
};

export type CatalogVariant = {
  id: string;
  product_id: string;
  size: string;
  color: string;
  stock: number;
  price_tnd: number | null;
};

export type CatalogProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  description_en: string | null;
  price_tnd: number | null;
  collection_id: string | null;
  is_published: boolean;
  is_customizable: boolean;
  images: CatalogImage[];
  variants: CatalogVariant[];
};

export type CatalogCollection = {
  id: string;
  slug: string;
  name: string;
  note: string;
  name_en: string;
  note_en: string;
  number: string;
  position: number;
};

export async function getPublishedProducts(): Promise<CatalogProduct[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: products, error } = await supabase
      .from("products")
      .select("id, collection_id, name, slug, description, description_en, price_tnd, is_published, is_customizable")
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (error || !products?.length) return [];
    const productIds = products.map((product) => product.id);
    const [imagesResult, variantsResult] = await Promise.all([
      supabase.from("product_images").select("*").in("product_id", productIds).order("position"),
      supabase.from("product_variants").select("id, product_id, size, color, stock, price_tnd").in("product_id", productIds),
    ]);

    if (imagesResult.error) console.error("Catalog image query failed:", imagesResult.error.code);
    if (variantsResult.error) console.error("Catalog variants query failed:", variantsResult.error.code);
    return products.map((product) => ({
      ...product,
      images: (imagesResult.data ?? []).filter((image) => image.product_id === product.id) as CatalogImage[],
      variants: (variantsResult.data ?? []).filter((variant) => variant.product_id === product.id) as CatalogVariant[],
    })) as CatalogProduct[];
  } catch {
    return [];
  }
}

export async function getPublishedCollections(): Promise<CatalogCollection[]> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("collections")
      .select("id, slug, name, note, name_en, note_en, number, position")
      .eq("is_published", true)
      .order("position");
    if (error) return [];
    return (data ?? []) as CatalogCollection[];
  } catch {
    return [];
  }
}

export function getProductImageUrl(images: CatalogImage[]) {
  const image = images[0];
  return image?.image_url ?? image?.url ?? image?.public_url ?? null;
}
