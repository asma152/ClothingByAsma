import { NextResponse } from "next/server";
import { getAdminContext, isSameOriginMutation } from "@/lib/admin";

type RouteContext = { params: Promise<{ id: string }> };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, context: RouteContext) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  try {
    const admin = await getAdminContext();
    if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });
    const { id } = await context.params;
    const body = await request.json() as { stock?: unknown };
    const stock = Number(body.stock);
    if (!uuidPattern.test(id) || !Number.isInteger(stock) || stock < 0 || stock > 100000) {
      return NextResponse.json({ error: "Le stock doit être un nombre entier entre 0 et 100 000." }, { status: 400 });
    }
    const { data, error } = await admin.supabase.from("product_variants").update({ stock }).eq("id", id).select("id, stock").maybeSingle();
    if (error) return NextResponse.json({ error: "Le stock n’a pas pu être mis à jour." }, { status: 400 });
    if (!data) return NextResponse.json({ error: "Variante introuvable." }, { status: 404 });
    return NextResponse.json({ stock: data.stock });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
