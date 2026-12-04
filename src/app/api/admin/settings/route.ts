import { NextResponse } from "next/server";
import { getAdminContext, isSameOriginMutation } from "@/lib/admin";

const fields = [
  "announcement",
  "announcement_en",
  "hero_eyebrow",
  "hero_eyebrow_en",
  "hero_title",
  "hero_title_en",
  "hero_tagline",
  "hero_tagline_en",
  "hero_description",
  "hero_description_en",
  "primary_cta",
  "primary_cta_en",
  "custom_cta",
  "custom_cta_en",
] as const;

export async function PATCH(request: Request) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  try {
    const admin = await getAdminContext();
    if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    const raw = (await request.json()) as Record<string, unknown>;
    const update: Record<string, string | number | boolean> = {};
    for (const field of fields) {
      const value = raw[field];
      if (typeof value !== "string" || !value.trim() || value.length > 300) {
        return NextResponse.json({ error: "Certains champs sont invalides." }, { status: 400 });
      }
      update[field] = value.trim();
    }
    const deliveryFee = Number(raw.delivery_fee_tnd);
    if (!Number.isFinite(deliveryFee) || deliveryFee < 0 || deliveryFee > 1000 || typeof raw.delivery_fee_confirmed !== "boolean") {
      return NextResponse.json({ error: "Frais de livraison invalides." }, { status: 400 });
    }
    update.delivery_fee_tnd = deliveryFee;
    update.delivery_fee_confirmed = raw.delivery_fee_confirmed;

    const { error } = await admin.supabase
      .from("site_settings")
      .update({ ...update, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) {
      console.error("Admin site settings update failed:", error.code);
      return NextResponse.json({ error: "Les réglages n’ont pas été enregistrés." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
