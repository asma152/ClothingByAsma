import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ step: "auth", message: "Connexion requise." }, { status: 401 });
    }

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) return NextResponse.json({ step: "profile", message: "Vérification du profil impossible." }, { status: 500 });
    if (profile?.role !== "admin") {
      return NextResponse.json({ step: "role", message: "Ce compte ne possède pas le rôle administrateur." }, { status: 403 });
    }
    return NextResponse.json({ ok: true, message: "Administrateur vérifié." });
  } catch {
    return NextResponse.json({ message: "Configuration d’authentification indisponible." }, { status: 500 });
  }
}
