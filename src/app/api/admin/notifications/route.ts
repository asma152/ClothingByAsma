import { NextResponse } from "next/server";
import { getAdminContext } from "@/lib/admin";
import { LOW_STOCK_THRESHOLD } from "@/lib/inventory";

export async function GET() {
  const admin = await getAdminContext();
  if (!admin) return NextResponse.json({ error: "Accès refusé." }, { status: 401 });

  const [{ count: newQuotes, error: quotesError }, { count: newOrders, error: ordersError }, { count: newMessages, error: messagesError }, { count: lowStock, error: stockError }] = await Promise.all([
    admin.supabase
    .from("quote_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "new"),
    admin.supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    admin.supabase
      .from("customer_messages")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    admin.supabase
      .from("product_variants")
      .select("id", { count: "exact", head: true })
      .lte("stock", LOW_STOCK_THRESHOLD),
  ]);
  if (quotesError || ordersError || stockError) return NextResponse.json({ error: "Notifications indisponibles." }, { status: 500 });
  // Keep order and stock alerts available while a store applies the inbox migration.
  const visibleMessageCount = messagesError ? 0 : newMessages ?? 0;
  return NextResponse.json({ newQuotes: newQuotes ?? 0, newOrders: newOrders ?? 0, newMessages: visibleMessageCount, lowStock: lowStock ?? 0 }, { headers: { "Cache-Control": "no-store" } });
}
