import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminContext, isSameOriginMutation } from "@/lib/admin";

type RouteContext = { params: Promise<{ id: string }> };
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const imageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function hasImageSignature(contentType: string, bytes: Uint8Array) {
  if (contentType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (contentType === "image/png") return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (contentType === "image/webp") {
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }

  try {
    const admin = await getAdminContext();
    if (!admin) return NextResponse.json({ error: "Session admin expirée ou rôle administrateur manquant. Reconnecte-toi à l’espace admin puis réessaie." }, { status: 401 });
    const { id: productId } = await context.params;
    const { data: product } = await admin.supabase
      .from("products")
      .select("id, name")
      .eq("id", productId)
      .maybeSingle();
    if (!product) return NextResponse.json({ error: "Produit introuvable." }, { status: 404 });

    const form = await request.formData();
    const files = form.getAll("images").filter((entry): entry is File => entry instanceof File);
    const colorValue = form.get("color");
    const color = typeof colorValue === "string" ? colorValue.trim() : "";
    if (!files.length || files.length > 5) {
      return NextResponse.json({ error: "Choisis entre 1 et 5 photos." }, { status: 400 });
    }
    if (color.length > 48) return NextResponse.json({ error: "Couleur invalide." }, { status: 400 });
    if (color) {
      const { data: matchingVariant, error: variantError } = await admin.supabase
        .from("product_variants")
        .select("id")
        .eq("product_id", productId)
        .eq("color", color)
        .limit(1)
        .maybeSingle();
      if (variantError || !matchingVariant) {
        return NextResponse.json({ error: "Ajoute d’abord une variante avec cette couleur." }, { status: 400 });
      }
    }
    if (files.some((file) => !imageTypes.has(file.type) || file.size > MAX_FILE_SIZE || file.size === 0)) {
      return NextResponse.json({ error: "Photos JPG, PNG ou WebP de 5 Mo maximum." }, { status: 400 });
    }

    const { count } = await admin.supabase
      .from("product_images")
      .select("id", { count: "exact", head: true })
      .eq("product_id", productId);
    const savedPaths: string[] = [];
    const savedRows: { product_id: string; image_url: string; storage_path: string; alt_text: string; position: number; color: string | null }[] = [];

    for (const [index, file] of files.entries()) {
      const extension = imageTypes.get(file.type);
      if (!extension) continue;
      const path = `${productId}/${randomUUID()}.${extension}`;
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!hasImageSignature(file.type, bytes)) {
        await admin.supabase.storage.from("product-images").remove(savedPaths);
        return NextResponse.json({ error: "Le contenu d’une photo ne correspond pas à son format." }, { status: 400 });
      }
      const { error: uploadError } = await admin.supabase.storage
        .from("product-images")
        .upload(path, bytes, {
          contentType: file.type,
          cacheControl: "31536000",
          upsert: false,
        });
      if (uploadError) {
        await admin.supabase.storage.from("product-images").remove(savedPaths);
        return NextResponse.json({ error: "Impossible d’envoyer les photos." }, { status: 400 });
      }

      savedPaths.push(path);
      const { data } = admin.supabase.storage.from("product-images").getPublicUrl(path);
      savedRows.push({
        product_id: productId,
        image_url: data.publicUrl,
        storage_path: path,
        alt_text: `${product.name} - photo ${index + 1}`,
        position: (count ?? 0) + index,
        color: color || null,
      });
    }

    const { data: images, error: insertError } = await admin.supabase
      .from("product_images")
      .insert(savedRows)
      .select("id, image_url, alt_text, position");
    if (insertError) {
      await admin.supabase.storage.from("product-images").remove(savedPaths);
      console.error("Admin image record create failed:", insertError.code);
      return NextResponse.json({ error: "Impossible d’enregistrer les photos." }, { status: 400 });
    }

    return NextResponse.json({ images }, { status: 201 });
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
    const { id: productId } = await context.params;
    const imageId = new URL(request.url).searchParams.get("imageId");
    if (!imageId) return NextResponse.json({ error: "Photo introuvable." }, { status: 400 });

    const { data: image, error: imageError } = await admin.supabase
      .from("product_images")
      .select("id, storage_path")
      .eq("product_id", productId)
      .eq("id", imageId)
      .maybeSingle();
    if (imageError) return NextResponse.json({ error: "Impossible de charger cette photo." }, { status: 400 });
    if (!image) return NextResponse.json({ error: "Photo introuvable pour ce produit." }, { status: 404 });

    const { error: deleteError } = await admin.supabase
      .from("product_images")
      .delete()
      .eq("product_id", productId)
      .eq("id", imageId);
    if (deleteError) {
      console.error("Admin product image delete failed:", deleteError.code);
      return NextResponse.json({ error: "Impossible de supprimer cette photo." }, { status: 400 });
    }

    let warning: string | undefined;
    if (image.storage_path) {
      const { error: storageError } = await admin.supabase.storage.from("product-images").remove([image.storage_path]);
      if (storageError) {
        console.error("Admin product image storage cleanup failed:", storageError.message);
        warning = "La photo a été retirée du produit, mais son fichier n’a pas pu être supprimé du stockage.";
      }
    }

    return NextResponse.json({ ok: true, warning });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
