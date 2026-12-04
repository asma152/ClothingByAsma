import { NextResponse } from "next/server";
import { getAdminContext, isSameOriginMutation } from "@/lib/admin";
import { parseProductInput } from "@/lib/product-input";
import { logProductSaveError, productSaveError } from "@/lib/product-save-error";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }

  try {
    const admin = await getAdminContext();
    if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    const { id } = await context.params;
    const input = parseProductInput({ ...(await request.json()), id });
    if (!input) {
      return NextResponse.json({ error: "Vérifie le nom, le prix et les variantes." }, { status: 400 });
    }

    const { data: product, error: productError } = await admin.supabase
      .from("products")
      .update({
        name: input.name,
        description: input.description,
        description_en: input.descriptionEn,
        price_tnd: input.priceTnd,
        collection_id: input.collectionId,
        is_customizable: input.isCustomizable,
        is_published: input.isPublished,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id, name, slug")
      .maybeSingle();

    if (productError || !product) {
      console.error("Admin product update failed:", productError?.code);
      return NextResponse.json({ error: "Produit introuvable ou non modifié." }, { status: 404 });
    }

    const { data: currentVariants, error: currentError } = await admin.supabase
      .from("product_variants")
      .select("id, size, color")
      .eq("product_id", id);
    if (currentError) {
      return NextResponse.json({ error: "Impossible de charger les variantes." }, { status: 400 });
    }

    let savedVariants: { id: string; size: string; color: string }[] = [];
    if (input.variants.length) {
      const { data, error: saveError } = await admin.supabase
        .from("product_variants")
        .upsert(input.variants.map((variant) => ({
          product_id: id,
          size: variant.size,
          color: variant.color,
          color_name: variant.color,
          stock: variant.stock,
          price_tnd: variant.priceTnd,
        })), { onConflict: "product_id,size,color" })
        .select("id, size, color");

      if (saveError) {
        logProductSaveError("Admin variants update failed:", saveError);
        return NextResponse.json({ error: productSaveError(saveError) }, { status: 400 });
      }
      savedVariants = data ?? [];
    }

    const retained = new Set(savedVariants.map((variant) => variant.id));
    const stale = (currentVariants ?? [])
      .filter((variant) => !retained.has(variant.id))
      .map((variant) => variant.id);
    if (stale.length) {
      const { error: deleteError } = await admin.supabase
        .from("product_variants")
        .delete()
        .in("id", stale);
      if (deleteError) {
        return NextResponse.json({ error: "Certaines variantes n’ont pas été retirées." }, { status: 400 });
      }
    }

    const existingColorsByVariantId = new Map<string, string>((currentVariants ?? []).map((variant): [string, string] => [variant.id, variant.color]));
    const nextColorsByExistingColor = new Map<string, Set<string>>();
    input.variants.forEach((variant) => {
      if (!variant.id) return;
      const existingColor = existingColorsByVariantId.get(variant.id);
      if (!existingColor || existingColor === variant.color) return;
      const nextColors = nextColorsByExistingColor.get(existingColor) ?? new Set<string>();
      nextColors.add(variant.color);
      nextColorsByExistingColor.set(existingColor, nextColors);
    });

    for (const [existingColor, nextColors] of nextColorsByExistingColor) {
      if (nextColors.size !== 1) continue;
      const nextColor = [...nextColors][0];
      if (!nextColor) continue;
      const { error: imageUpdateError } = await admin.supabase
        .from("product_images")
        .update({ color: nextColor })
        .eq("product_id", id)
        .eq("color", existingColor);
      if (imageUpdateError) {
        console.error("Admin product image color update failed:", imageUpdateError.code);
        return NextResponse.json({ error: "Le produit est enregistré, mais les couleurs des photos n’ont pas pu être mises à jour." }, { status: 400 });
      }
    }

    return NextResponse.json({ product });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }

  try {
    const admin = await getAdminContext();
    if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    const { id } = await context.params;
    const { data: images } = await admin.supabase
      .from("product_images")
      .select("storage_path")
      .eq("product_id", id);

    const { data: deleted, error } = await admin.supabase
      .from("products")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) {
      console.error("Admin product delete failed:", error.code);
      return NextResponse.json({ error: "Le produit n’a pas pu être supprimé." }, { status: 400 });
    }
    if (!deleted) return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });

    const paths = (images ?? []).map((image) => image.storage_path).filter((path): path is string => Boolean(path));
    for (let offset = 0; offset < paths.length; offset += 100) {
      const { error: storageError } = await admin.supabase.storage.from("product-images").remove(paths.slice(offset, offset + 100));
      if (storageError) console.error("Deleted product image cleanup failed:", storageError.message);
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
