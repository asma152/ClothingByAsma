import { NextResponse } from "next/server";
import { getAdminContext, isSameOriginMutation } from "@/lib/admin";
import { createSlug, parseProductInput } from "@/lib/product-input";
import { logProductSaveError, productSaveError } from "@/lib/product-save-error";

export async function POST(request: Request) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }

  try {
    const admin = await getAdminContext();
    if (!admin) return NextResponse.json({ error: "Session admin expirée ou rôle administrateur manquant. Reconnecte-toi à l’espace admin puis réessaie." }, { status: 401 });

    const input = parseProductInput(await request.json());
    if (!input) {
      return NextResponse.json(
        { error: "Vérifie le nom, le prix et les variantes du hoodie." },
        { status: 400 },
      );
    }

    const slugBase = createSlug(input.name);
    let slug = slugBase;
    const { data: duplicate } = await admin.supabase
      .from("products")
      .select("id")
      .eq("slug", slugBase)
      .maybeSingle();
    if (duplicate) slug = `${slugBase}-${crypto.randomUUID().slice(0, 6)}`;

    const { data: product, error: productError } = await admin.supabase
      .from("products")
      .insert({
        name: input.name,
        slug,
        description: input.description,
        description_en: input.descriptionEn,
        price_tnd: input.priceTnd,
        collection_id: input.collectionId,
        is_customizable: input.isCustomizable,
        is_published: input.isPublished,
      })
      .select("id, name, slug")
      .single();

    if (productError || !product) {
      console.error("Admin product create failed:", productError?.code);
      return NextResponse.json({ error: "Impossible d’enregistrer le hoodie." }, { status: 400 });
    }

    if (input.variants.length) {
      const { error: variantsError } = await admin.supabase
        .from("product_variants")
        .insert(input.variants.map((variant) => ({
          product_id: product.id,
          size: variant.size,
          color: variant.color,
          color_name: variant.color,
          stock: variant.stock,
          price_tnd: variant.priceTnd,
        })));

      if (variantsError) {
        const { error: rollbackError } = await admin.supabase.from("products").delete().eq("id", product.id);
        logProductSaveError("Admin variants create failed:", variantsError);
        if (rollbackError) logProductSaveError("Admin product rollback failed:", rollbackError);
        return NextResponse.json({ error: productSaveError(variantsError) }, { status: 400 });
      }
    }

    return NextResponse.json({ product }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
