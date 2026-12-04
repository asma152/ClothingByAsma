import { NextResponse } from "next/server";
import { getAdminContext, isSameOriginMutation } from "@/lib/admin";
import { createSlug } from "@/lib/product-input";

export async function POST(request: Request) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  try {
    const admin = await getAdminContext();
    if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    const body = (await request.json()) as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const note = typeof body.note === "string" ? body.note.trim() : "";
    const nameEn = typeof body.nameEn === "string" ? body.nameEn.trim() : "";
    const noteEn = typeof body.noteEn === "string" ? body.noteEn.trim() : "";
    const position = Number(body.position ?? 0);
    if (!name || name.length > 80 || note.length > 160 || nameEn.length > 80 || noteEn.length > 160 || !Number.isInteger(position) || position < 0 || position > 999) {
      return NextResponse.json({ error: "Nom, description ou ordre invalide." }, { status: 400 });
    }
    const base = createSlug(name);
    const { data: exists } = await admin.supabase.from("collections").select("id").eq("slug", base).maybeSingle();
    const slug = exists ? `${base}-${crypto.randomUUID().slice(0, 6)}` : base;
    const { data, error } = await admin.supabase
      .from("collections")
      .insert({ slug, name, note, name_en: nameEn, note_en: noteEn, number: String(position + 1).padStart(2, "0"), position, is_published: body.isPublished !== false })
      .select("id, slug, name, note, name_en, note_en, number, position, is_published")
      .single();
    if (error) {
      return NextResponse.json({ error: "Impossible d’ajouter la collection." }, { status: 400 });
    }
    return NextResponse.json({ collection: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
