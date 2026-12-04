import { NextResponse } from "next/server";
import { releaseExpiredKonnectOrders } from "@/lib/konnect-reconcile";

export async function GET(request: Request) {
  const secret = process.env.PAYMENT_CLEANUP_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  try {
    const released = await releaseExpiredKonnectOrders();
    return NextResponse.json({ released });
  } catch (error) {
    console.error("Konnect order cleanup failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Nettoyage des paiements expirés impossible." }, { status: 503 });
  }
}
