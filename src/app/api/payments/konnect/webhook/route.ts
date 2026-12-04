import { NextResponse } from "next/server";
import { reconcileKonnectPayment } from "@/lib/konnect-reconcile";

export async function GET(request: Request) {
  const paymentReference = new URL(request.url).searchParams.get("payment_ref");
  if (!paymentReference || !/^[A-Za-z0-9_-]{8,128}$/.test(paymentReference)) {
    return NextResponse.json({ error: "Référence de paiement invalide." }, { status: 400 });
  }

  try {
    const result = await reconcileKonnectPayment(paymentReference);
    if (result.state === "unknown") return NextResponse.json({ error: "Paiement inconnu." }, { status: 404 });
    if (result.state === "invalid" || result.state === "amount_mismatch" || result.state === "not_payable") {
      console.error("Konnect webhook could not confirm payment:", { paymentReference, state: result.state });
      return NextResponse.json({ error: "Le paiement ne correspond pas à la commande." }, { status: 409 });
    }
    return NextResponse.json({ received: true, state: result.state });
  } catch (error) {
    console.error("Konnect webhook verification failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Vérification du paiement impossible." }, { status: 503 });
  }
}
