import { NextResponse } from "next/server";
import { getAdminContext, isSameOriginMutation } from "@/lib/admin";

const statuses = new Set(["new", "in_progress", "resolved"]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
  try {
    const { id } = await params;
    const body = await request.json() as { status?: string };
    if (!body.status || !statuses.has(body.status)) return NextResponse.json({ error: "Statut invalide." }, { status: 400 });
    const { data, error } = await admin.supabase.from("customer_messages").update({ status: body.status }).eq("id", id).select("id").maybeSingle();
    if (error || !data) return NextResponse.json({ error: "Impossible de modifier ce message." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
