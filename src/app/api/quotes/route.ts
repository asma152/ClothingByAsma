import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isSameOriginMutation } from "@/lib/admin";
import { CUSTOMIZATION_FEE_TND } from "@/lib/pricing";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { sendStoreAlert } from "@/lib/store-alerts";

const MAX_REFERENCE_SIZE = 5 * 1024 * 1024;
const referenceTypes = new Map([["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"]]);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function hasImageSignature(contentType: string, bytes: Uint8Array) {
  if (contentType === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (contentType === "image/png") return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (contentType === "image/webp") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  return false;
}

export async function POST(request: Request) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  try {
    const form = await request.formData();
    const value = (key: string) => typeof form.get(key) === "string" ? String(form.get(key)).trim() : "";
    if (value("website")) {
      return NextResponse.json({ ok: true }, { status: 202 });
    }

    const name = value("name");
    const phone = value("phone");
    const email = value("email");
    const productId = value("productId");
    const variantId = value("variantId");
    const note = value("note");
    let rawDesign: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(value("design")) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) rawDesign = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "La configuration de personnalisation est invalide." }, { status: 400 });
    }
    const design = {
      text: typeof rawDesign.text === "string" ? rawDesign.text.slice(0, 80) : "",
      placement: typeof rawDesign.placement === "string" ? rawDesign.placement.slice(0, 32) : "centre",
      garment: "Hoodie vierge",
      productSlug: typeof rawDesign.productSlug === "string" ? rawDesign.productSlug.slice(0, 120) : "",
      productId,
      variantId,
      basePriceTnd: null as number | null,
      customizationFeeTnd: CUSTOMIZATION_FEE_TND,
      estimatedTotalTnd: null as number | null,
      colorHex: typeof rawDesign.colorHex === "string" && /^#[0-9a-f]{6}$/i.test(rawDesign.colorHex) ? rawDesign.colorHex : "#191919",
    };
    if (name.length < 2 || name.length > 100 || !/^\+?[0-9 ()-]{8,20}$/.test(phone) || !uuidPattern.test(productId) || !uuidPattern.test(variantId) || note.length > 2000 || (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))) {
      return NextResponse.json({ error: "Vérifie tes coordonnées et ta demande." }, { status: 400 });
    }

    const referencePhoto = form.get("referencePhoto");
    if (referencePhoto !== null && (!(referencePhoto instanceof File) || referencePhoto.size === 0 || referencePhoto.size > MAX_REFERENCE_SIZE || !referenceTypes.has(referencePhoto.type))) {
      return NextResponse.json({ error: "La photo doit être un JPG, PNG ou WebP de 5 Mo maximum." }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    const [{ data: product }, { data: variant }] = await Promise.all([
      supabase.from("products").select("id, name, slug, price_tnd").eq("id", productId).eq("is_published", true).eq("is_customizable", true).maybeSingle(),
      supabase.from("product_variants").select("id, product_id, size, color, stock, price_tnd").eq("id", variantId).eq("product_id", productId).maybeSingle(),
    ]);
    if (!product || !variant || variant.stock < 1) {
      return NextResponse.json({ error: "Ce hoodie vierge ou cette variante n’est plus disponible. Choisis une taille en stock." }, { status: 409 });
    }
    const garment = product.name;
    const size = variant.size;
    const color = variant.color;
    design.garment = garment;
    design.productSlug = product.slug;
    const basePrice = variant.price_tnd ?? product.price_tnd;
    design.basePriceTnd = basePrice === null ? null : Number(basePrice);
    design.estimatedTotalTnd = basePrice === null ? null : Number(basePrice) + CUSTOMIZATION_FEE_TND;
    let referenceImagePath: string | null = null;
    if (referencePhoto instanceof File) {
      const extension = referenceTypes.get(referencePhoto.type);
      const bytes = new Uint8Array(await referencePhoto.arrayBuffer());
      if (!extension || !hasImageSignature(referencePhoto.type, bytes)) {
        return NextResponse.json({ error: "Le contenu de la photo ne correspond pas à son format." }, { status: 400 });
      }
      referenceImagePath = `${randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("quote-references").upload(referenceImagePath, bytes, {
        contentType: referencePhoto.type,
        cacheControl: "3600",
        upsert: false,
      });
      if (uploadError) {
        console.error("Quote reference upload failed:", uploadError.message);
        return NextResponse.json({ error: "La photo n’a pas pu être envoyée. Réessaie ou envoie ta demande sans photo." }, { status: 400 });
      }
    }

    const { error } = await supabase.from("quote_requests").insert({
      customer_name: name,
      phone,
      email: email || null,
      garment,
      size,
      color,
      design,
      note,
      reference_image_path: referenceImagePath,
      status: "new",
    });
    if (error) {
      console.error("Quote submission failed:", error.code);
      if (referenceImagePath) await supabase.storage.from("quote-references").remove([referenceImagePath]);
      return NextResponse.json({ error: "La demande n’a pas pu être envoyée." }, { status: 400 });
    }
    await sendStoreAlert({
      subject: `Nouvelle demande personnalisée · ${name}`,
      title: "Nouvelle demande de personnalisation",
      details: [`Cliente : ${name}`, `Téléphone : ${phone}`, `Hoodie : ${garment} · ${size} · ${color}`],
      adminPath: "/admin/devis",
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
