import { NextResponse } from "next/server";
import { isSameOriginMutation } from "@/lib/admin";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { sendStoreAlert } from "@/lib/store-alerts";

const topics = new Set(["order", "return", "complaint", "other"]);

export async function POST(request: Request) {
  if (!isSameOriginMutation(request)) return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  try {
    const form = await request.formData();
    const value = (key: string) => typeof form.get(key) === "string" ? String(form.get(key)).trim() : "";
    if (value("website")) return NextResponse.json({ ok: true }, { status: 202 });
    const name = value("name");
    const phone = value("phone");
    const email = value("email");
    const topic = value("topic");
    const reference = value("reference");
    const message = value("message");
    if (name.length < 2 || name.length > 100 || !/^\+?[0-9 ()-]{8,30}$/.test(phone) || (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) || !topics.has(topic) || reference.length > 80 || message.length < 10 || message.length > 3000) {
      return NextResponse.json({ error: "Vérifie les coordonnées et le contenu de ton message." }, { status: 400 });
    }
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from("customer_messages").insert({ customer_name: name, phone, email: email || null, topic, order_reference: reference, message, status: "new" });
    if (error) {
      console.error("Customer message submission failed:", error.code);
      return NextResponse.json({ error: "Le formulaire n’est pas encore activé. Réessaie plus tard ou contacte-nous par téléphone." }, { status: 503 });
    }
    const topicLabels: Record<string, string> = { order: "Question sur une commande", return: "Échange ou retour", complaint: "Réclamation", other: "Autre demande" };
    await sendStoreAlert({
      subject: `${topicLabels[topic]} reçue · ${name}`,
      title: "Nouveau message du service client",
      details: [`Sujet : ${topicLabels[topic]}`, `Cliente : ${name}`, `Téléphone : ${phone}`, `Référence : ${reference || "non renseignée"}`],
      adminPath: "/admin/messages",
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
