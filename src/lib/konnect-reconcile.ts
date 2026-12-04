import { createSupabaseAdminClient } from "@/lib/supabase-admin";
import { getKonnectPayment } from "@/lib/konnect";

export async function reconcileKonnectPayment(paymentReference: string) {
  const admin = createSupabaseAdminClient();
  const { data: order, error: lookupError } = await admin
    .from("orders")
    .select("id, status, total_tnd, payment_status, payment_expires_at")
    .eq("payment_reference", paymentReference)
    .maybeSingle();
  if (lookupError) throw new Error("Impossible de retrouver la commande Konnect.");
  if (!order) return { state: "unknown" as const };

  const payment = await getKonnectPayment(paymentReference);
  if (payment.orderId !== order.id || payment.token !== "TND") {
    return { state: "invalid" as const };
  }

  if (payment.status === "completed") {
    const receivedAmount = Number(payment.reachedAmount ?? payment.amount);
    const expectedAmount = Math.round(Number(order.total_tnd) * 1000);
    if (!Number.isFinite(receivedAmount) || receivedAmount !== expectedAmount) {
      return { state: "amount_mismatch" as const };
    }
    if (order.payment_status === "paid") return { state: "paid" as const };
    if (order.payment_status !== "pending" || order.status === "cancelled") {
      return { state: "not_payable" as const };
    }

    const { data: updated, error: updateError } = await admin
      .from("orders")
      .update({ payment_status: "paid", payment_paid_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("id", order.id)
      .eq("payment_status", "pending")
      .neq("status", "cancelled")
      .select("id")
      .maybeSingle();
    if (updateError) throw new Error("Impossible d’enregistrer le paiement Konnect.");
    return { state: updated ? "paid" as const : "not_payable" as const };
  }

  const expiry = order.payment_expires_at ? new Date(order.payment_expires_at).getTime() : Number.NaN;
  if (order.payment_status === "pending" && Number.isFinite(expiry) && expiry <= Date.now()) {
    const { error: releaseError } = await admin.rpc("release_konnect_order", { p_order_id: order.id });
    if (releaseError) throw new Error("Impossible de libérer le stock de la commande expirée.");
    return { state: "expired" as const };
  }

  return { state: order.payment_status === "paid" ? "paid" as const : "pending" as const };
}

export async function releaseExpiredKonnectOrders() {
  const admin = createSupabaseAdminClient();
  const { data: orders, error } = await admin
    .from("orders")
    .select("id, payment_reference")
    .eq("payment_method", "konnect")
    .eq("payment_status", "pending")
    .lt("payment_expires_at", new Date().toISOString())
    .limit(100);
  if (error) throw new Error("Impossible de trouver les commandes Konnect expirées.");

  let released = 0;
  for (const order of orders ?? []) {
    if (order.payment_reference) {
      const result = await reconcileKonnectPayment(order.payment_reference);
      if (result.state === "paid") continue;
      if (result.state !== "expired") continue;
    } else {
      const { data, error: releaseError } = await admin.rpc("release_konnect_order", { p_order_id: order.id });
      if (releaseError) throw new Error("Impossible de libérer le stock de la commande expirée.");
      if (!data) continue;
    }
    released += 1;
  }
  return released;
}
