import { NextResponse } from "next/server";
import { getAdminContext, isSameOriginMutation } from "@/lib/admin";

type RouteContext = { params: Promise<{ id: string }> };
const statuses = ["new", "contacted", "quoted", "closed"] as const;

export async function PATCH(request: Request, context: RouteContext) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  try {
    const admin = await getAdminContext();
    if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    const { id } = await context.params;
    const body = (await request.json()) as { status?: unknown };
    if (typeof body.status !== "string" || !statuses.includes(body.status as (typeof statuses)[number])) {
      return NextResponse.json({ error: "Statut de demande invalide." }, { status: 400 });
    }
    const { error } = await admin.supabase.from("quote_requests").update({ status: body.status }).eq("id", id);
    if (error) return NextResponse.json({ error: "Impossible de modifier cette demande." }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
