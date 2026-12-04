import { NextResponse } from "next/server";
import { getAdminContext, isSameOriginMutation } from "@/lib/admin";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  try {
    const admin = await getAdminContext();
    if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    const { id } = await context.params;
    const body = (await request.json()) as Record<string, unknown>;
    const update: Record<string, string | number | boolean> = {};
    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim() || body.name.length > 80) {
        return NextResponse.json({ error: "Nom de collection invalide." }, { status: 400 });
      }
      update.name = body.name.trim();
    }
    if (body.note !== undefined) {
      if (typeof body.note !== "string" || body.note.length > 160) {
        return NextResponse.json({ error: "Description invalide." }, { status: 400 });
      }
      update.note = body.note.trim();
    }
    if (body.nameEn !== undefined) {
      if (typeof body.nameEn !== "string" || body.nameEn.length > 80) {
        return NextResponse.json({ error: "English collection name is invalid." }, { status: 400 });
      }
      update.name_en = body.nameEn.trim();
    }
    if (body.noteEn !== undefined) {
      if (typeof body.noteEn !== "string" || body.noteEn.length > 160) {
        return NextResponse.json({ error: "English description is invalid." }, { status: 400 });
      }
      update.note_en = body.noteEn.trim();
    }
    if (body.position !== undefined) {
      const position = Number(body.position);
      if (!Number.isInteger(position) || position < 0 || position > 999) {
        return NextResponse.json({ error: "Ordre invalide." }, { status: 400 });
      }
      update.position = position;
      update.number = String(position + 1).padStart(2, "0");
    }
    if (typeof body.isPublished === "boolean") update.is_published = body.isPublished;
    update.updated_at = new Date().toISOString();

    const { data, error } = await admin.supabase
      .from("collections")
      .update(update)
      .eq("id", id)
      .select("id, slug, name, note, name_en, note_en, number, position, is_published")
      .maybeSingle();
    if (error || !data) return NextResponse.json({ error: "Collection introuvable." }, { status: 404 });
    return NextResponse.json({ collection: data });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
  const { id } = await context.params;
  const { error } = await admin.supabase.from("collections").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Impossible de supprimer cette collection." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
