import { NextResponse } from "next/server";
import { isSameOriginMutation } from "@/lib/admin";
import { createKonnectPayment, isKonnectConfigured } from "@/lib/konnect";
import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { sendStoreAlert } from "@/lib/store-alerts";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const phonePattern = /^\+?[0-9 ()-]{8,20}$/;

export async function POST(request: Request) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: "Requête refusée." }, { status: 403 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const customer = body.customer as Record<string, unknown> | null;
    const items = body.items;
    const idempotencyKey = body.idempotencyKey;
    const paymentMethod = body.paymentMethod === "konnect" ? "konnect" : "cash_on_delivery";
    if (!customer || typeof customer !== "object" || Array.isArray(customer) || !Array.isArray(items) || items.length < 1 || items.length > 30 || typeof idempotencyKey !== "string" || !uuidPattern.test(idempotencyKey)) {
      return NextResponse.json({ error: "Les informations de commande sont incomplètes." }, { status: 400 });
    }
    if (paymentMethod === "konnect" && !isKonnectConfigured()) {
      return NextResponse.json({ error: "Le paiement en ligne n’est pas encore configuré." }, { status: 503 });
    }

    const name = typeof customer.name === "string" ? customer.name.trim() : "";
    const phone = typeof customer.phone === "string" ? customer.phone.trim() : "";
    const email = typeof customer.email === "string" ? customer.email.trim() : "";
    const governorate = typeof customer.governorate === "string" ? customer.governorate.trim() : "";
    const address = typeof customer.address === "string" ? customer.address.trim() : "";
    const note = typeof customer.note === "string" ? customer.note.trim() : "";
    if (name.length < 2 || name.length > 100 || !phonePattern.test(phone) || governorate.length < 2 || governorate.length > 80 || address.length < 5 || address.length > 500 || note.length > 1000 || (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))) {
      return NextResponse.json({ error: "Vérifie ton nom, ton téléphone et ton adresse de livraison." }, { status: 400 });
    }

    const safeItems: { variantId: string; quantity: number }[] = [];
    for (const item of items) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return NextResponse.json({ error: "Le panier contient une variante invalide." }, { status: 400 });
      }
      const row = item as Record<string, unknown>;
      const quantity = Number(row.quantity);
      if (typeof row.variantId !== "string" || !uuidPattern.test(row.variantId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        return NextResponse.json({ error: "Le panier contient une variante invalide." }, { status: 400 });
      }
      safeItems.push({ variantId: row.variantId, quantity });
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc(paymentMethod === "konnect" ? "place_konnect_order" : "place_order", {
      p_customer: { name, phone, email: email || null, governorate, address, note },
      p_items: safeItems,
      p_idempotency_key: idempotencyKey,
    });
    if (error) {
      if (error.code === "23514") return NextResponse.json({ error: "Un article vient d’être épuisé. Actualise ton panier." }, { status: 409 });
      if (error.code === "22023") return NextResponse.json({ error: "Vérifie les informations saisies." }, { status: 400 });
      if (error.code === "55000") return NextResponse.json({ error: "Les frais de livraison doivent être configurés par la boutique." }, { status: 409 });
      console.error("Order submission failed:", { code: error.code, message: error.message, hint: error.hint });
      if (error.code === "PGRST202" || error.message.includes(paymentMethod === "konnect" ? "place_konnect_order" : "place_order")) {
        return NextResponse.json({ error: "La fonction de commande manque dans Supabase. Applique les migrations de la boutique." }, { status: 503 });
      }
      if (error.code === "23502") {
        return NextResponse.json({ error: "La table orders exige encore le champ ville. Applique la migration 202610100006_fix_legacy_order_city_status.sql, puis réessaie." }, { status: 503 });
      }
      if (error.code === "42703") {
        return NextResponse.json({ error: "Il manque des colonnes dans les tables de commandes. Applique les migrations de la boutique." }, { status: 503 });
      }
      if (["42P01", "PGRST204", "PGRST205"].includes(error.code ?? "")) {
        return NextResponse.json({ error: `Le schéma des commandes Supabase est incomplet (code ${error.code}). Applique les migrations de la boutique.` }, { status: 503 });
      }
      if (error.code === "42501") {
        return NextResponse.json({ error: "Supabase refuse l’accès à la fonction de commande. Vérifie ses droits d’exécution." }, { status: 503 });
      }
      return NextResponse.json({ error: `La commande n’a pas pu être enregistrée (code Supabase ${error.code ?? "inconnu"}). Réessaie ou vérifie le terminal du serveur.` }, { status: 500 });
    }

    const order = data as { id?: string; reference?: string; total_tnd?: number; duplicate?: boolean } | null;
    if (!order?.reference) return NextResponse.json({ error: "La commande n’a pas pu être créée." }, { status: 500 });
    if (!order.duplicate) {
      await sendStoreAlert({
        subject: `Nouvelle commande ${order.reference}`,
        title: "Nouvelle commande reçue",
        details: [`Référence : ${order.reference}`, `Cliente : ${name}`, `Téléphone : ${phone}`, `Montant : ${Number(order.total_tnd ?? 0).toFixed(3)} DT`, `Paiement : ${paymentMethod === "konnect" ? "En ligne · Konnect" : "À la livraison"}`],
        adminPath: "/admin/commandes#new-orders",
      });
    }
    if (paymentMethod === "cash_on_delivery") return NextResponse.json({ order }, { status: 201 });

    const orderId = order.id;
    if (!orderId || !uuidPattern.test(orderId)) return NextResponse.json({ error: "La commande créée est invalide." }, { status: 500 });

    const admin = createSupabaseAdminClient();
    const { data: onlineOrder, error: orderLookupError } = await admin
      .from("orders")
      .select("id, public_reference, customer_name, phone, email, total_tnd, payment_status, payment_reference, payment_url")
      .eq("id", orderId)
      .maybeSingle();
    if (orderLookupError || !onlineOrder) {
      console.error("Konnect order lookup failed:", orderLookupError?.message);
      await admin.rpc("release_konnect_order", { p_order_id: orderId });
      return NextResponse.json({ error: "La commande est enregistrée, mais le paiement n’a pas pu démarrer. Contacte la boutique avec ta référence." }, { status: 503 });
    }

    if (onlineOrder.payment_status === "paid") {
      return NextResponse.json({ order: { ...order, reference: onlineOrder.public_reference, total_tnd: Number(onlineOrder.total_tnd) }, paymentComplete: true }, { status: 200 });
    }
    if (onlineOrder.payment_status !== "pending") {
      return NextResponse.json({ error: "Cette tentative de paiement a expiré. Actualise ton panier et recommence." }, { status: 409 });
    }
    if (onlineOrder.payment_reference && onlineOrder.payment_url) {
      return NextResponse.json({ order: { ...order, reference: onlineOrder.public_reference, total_tnd: Number(onlineOrder.total_tnd) }, paymentUrl: onlineOrder.payment_url }, { status: 200 });
    }

    try {
      const payment = await createKonnectPayment({
        orderId: onlineOrder.id,
        reference: onlineOrder.public_reference,
        amountTnd: Number(onlineOrder.total_tnd),
        customer: { name: onlineOrder.customer_name, phone: onlineOrder.phone, email: onlineOrder.email ?? "" },
      });
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      const { data: saved, error: saveError } = await admin
        .from("orders")
        .update({ payment_reference: payment.paymentReference, payment_url: payment.paymentUrl, payment_expires_at: expiresAt })
        .eq("id", onlineOrder.id)
        .eq("payment_status", "pending")
        .select("id")
        .maybeSingle();
      if (saveError || !saved) throw new Error("Le lien de paiement n’a pas pu être enregistré.");
      return NextResponse.json({ order: { ...order, reference: onlineOrder.public_reference, total_tnd: Number(onlineOrder.total_tnd) }, paymentUrl: payment.paymentUrl }, { status: 201 });
    } catch (paymentError) {
      console.error("Konnect payment initialization failed:", paymentError instanceof Error ? paymentError.message : "unknown error");
      await admin.rpc("release_konnect_order", { p_order_id: onlineOrder.id });
      return NextResponse.json({ error: "Le paiement en ligne n’a pas pu démarrer. Ton panier n’a pas été débité." }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
}
