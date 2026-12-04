import { NextResponse } from "next/server";
import { getAdminContext, isSameOriginMutation } from "@/lib/admin";

type RouteContext = { params: Promise<{ id: string }> };
const validStatuses = ["new", "confirmed", "preparing", "shipped", "delivered", "cancelled"] as const;

export async function PATCH(request: Request, context: RouteContext) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  try {
    const admin = await getAdminContext();
    if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    const { id } = await context.params;
    const body = (await request.json()) as { status?: unknown };
    if (typeof body.status !== "string" || !validStatuses.includes(body.status as (typeof validStatuses)[number])) {
      return NextResponse.json({ error: "Statut de commande invalide." }, { status: 400 });
    }
    const { data, error } = await admin.supabase.rpc("admin_update_order_status", {
      p_order_id: id,
      p_status: body.status,
    });
    if (error) return NextResponse.json({ error: "Impossible de modifier cette commande." }, { status: 400 });
    if (!data) return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
