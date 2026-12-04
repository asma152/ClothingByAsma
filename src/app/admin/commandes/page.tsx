import Link from "next/link";
import { OrderStatusSelect } from "@/components/admin/OrderStatusSelect";
import { requireAdminPage } from "@/lib/admin";

const statusNames: Record<string, string> = {
  new: "Nouvelle",
  confirmed: "Confirmée",
  preparing: "En préparation",
  shipped: "En livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};

const ORDERS_PER_PAGE = 50;
const VALID_STATUSES = ["new", "confirmed", "preparing", "shipped", "delivered", "cancelled"] as const;
const VALID_PAYMENTS = ["cash_on_delivery", "konnect"] as const;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function validDate(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/commandes">) {
  const { supabase } = await requireAdminPage();
  const query = await searchParams;
  const rawPage = first(query.page);
  const requestedPage = Number.parseInt(rawPage ?? "1", 10);
  const page = Number.isFinite(requestedPage) ? Math.max(1, requestedPage) : 1;
  const startValue = first(query.start);
  const endValue = first(query.end);
  const startDate = validDate(startValue);
  const endDate = validDate(endValue);
  const requestedStatus = first(query.status);
  const requestedPayment = first(query.payment);
  const status = VALID_STATUSES.find((item) => item === requestedStatus) ?? "";
  const payment = VALID_PAYMENTS.find((item) => item === requestedPayment) ?? "";
  let ordersQuery = supabase.from("orders").select("id, public_reference, customer_name, phone, email, governorate, address, customer_note, status, payment_method, payment_status, subtotal_tnd, delivery_fee_tnd, total_tnd, created_at", { count: "exact" }).order("created_at", { ascending: false });
  if (startDate) ordersQuery = ordersQuery.gte("created_at", startDate.toISOString());
  if (endDate) {
    const exclusiveEnd = new Date(endDate);
    exclusiveEnd.setUTCDate(exclusiveEnd.getUTCDate() + 1);
    ordersQuery = ordersQuery.lt("created_at", exclusiveEnd.toISOString());
  }
  if (status) ordersQuery = ordersQuery.eq("status", status);
  if (payment) ordersQuery = ordersQuery.eq("payment_method", payment);
  const { data: orders, count: orderCount } = await ordersQuery.range((page - 1) * ORDERS_PER_PAGE, page * ORDERS_PER_PAGE - 1);
  const orderIds = (orders ?? []).map((order) => order.id);
  const [{ data: items }, { data: history }] = await Promise.all([
    orderIds.length
      ? supabase.from("order_items").select("order_id, product_name, size, color, quantity, unit_price_tnd, line_total_tnd").in("order_id", orderIds)
      : Promise.resolve({ data: [] }),
    orderIds.length
      ? supabase.from("order_status_history").select("order_id, from_status, to_status, changed_at").in("order_id", orderIds).order("changed_at")
      : Promise.resolve({ data: [] }),
  ]);
  const allOrders = orders ?? [];
  const newOrders = allOrders.filter((order) => order.status === "new");
  const pastOrders = allOrders.filter((order) => order.status !== "new");
  const inDelivery = allOrders.filter((order) => order.status === "shipped").length;
  const totalPages = Math.max(1, Math.ceil((orderCount ?? 0) / ORDERS_PER_PAGE));
  const histories = new Map<string, typeof history>();
  (history ?? []).forEach((event) => histories.set(event.order_id, [...(histories.get(event.order_id) ?? []), event]));
  const paginationQuery = new URLSearchParams();
  if (startDate) paginationQuery.set("start", startDate.toISOString().slice(0, 10));
  if (endDate) paginationQuery.set("end", endDate.toISOString().slice(0, 10));
  if (status) paginationQuery.set("status", status);
  if (payment) paginationQuery.set("payment", payment);
  const pageHref = (targetPage: number) => {
    const params = new URLSearchParams(paginationQuery);
    params.set("page", String(targetPage));
    return `/admin/commandes?${params.toString()}#history`;
  };

  function renderOrders(orderList: typeof allOrders) {
    return orderList.length ? orderList.map((order) => (
      <article key={order.id} id={`order-${order.id}`} className={`scroll-mt-24 border bg-white p-5 md:p-7 ${order.status === "new" ? "border-[#8C3F32]/50" : "border-[#D8D0C4]"}`}>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-xs uppercase tracking-[0.14em]">{new Date(order.created_at).toLocaleString("fr-TN")}</p><h3 className="mt-2 flex flex-wrap items-center gap-2 text-xl font-semibold">{order.customer_name}<span className={`px-2 py-1 text-xs font-medium uppercase tracking-wide ${order.status === "cancelled" ? "bg-[#777] text-white" : "bg-[#26372f] text-white"}`}>{statusNames[order.status] ?? order.status}</span></h3><p className="mt-1 text-sm">{order.phone}{order.email ? ` · ${order.email}` : ""}</p></div>
          <OrderStatusSelect orderId={order.id} initialStatus={order.status} paymentPending={order.payment_method === "konnect" && order.payment_status === "pending"} />
        </header>
        <p className="mt-4 text-sm">{order.address}, {order.governorate}</p>
        {order.customer_note && <p className="mt-2 text-sm text-[#191919]/65">Note : {order.customer_note}</p>}
        <ul className="mt-4 space-y-2 border-t border-[#D8D0C4] pt-4 text-sm">
          {(items ?? []).filter((item) => item.order_id === order.id).map((item, index) => <li key={`${order.id}-${index}`} className="flex justify-between gap-4"><span>{item.quantity} × {item.product_name} — {item.size}, {item.color}</span><span>{Number(item.line_total_tnd).toFixed(3)} DT</span></li>)}
        </ul>
        <div className="mt-4 flex justify-between border-t border-[#D8D0C4] pt-4 text-sm"><span>Livraison {Number(order.delivery_fee_tnd).toFixed(3)} DT · {order.payment_method === "konnect" ? order.payment_status === "paid" ? "Paiement en ligne confirmé" : order.payment_status === "pending" ? "Paiement en ligne en attente" : "Paiement en ligne échoué" : "Paiement à la livraison"}</span><strong>{Number(order.total_tnd).toFixed(3)} DT</strong></div>
        <p className="mt-3 break-all text-xs text-[#191919]/50">Référence {order.public_reference}</p>
        {(histories.get(order.id)?.length ?? 0) > 0 && <details className="mt-4 border-t border-[#D8D0C4] pt-4"><summary className="cursor-pointer text-sm font-medium">Historique de commande et livraison</summary><ol className="mt-3 space-y-2 border-l border-[#D8D0C4] pl-4">{histories.get(order.id)?.map((event) => <li key={`${event.order_id}-${event.to_status}-${event.changed_at}`} className="text-sm"><span className="font-medium">{statusNames[event.to_status] ?? event.to_status}</span><span className="ml-2 text-xs text-[#191919]/55">{new Date(event.changed_at).toLocaleString("fr-TN")}</span></li>)}</ol></details>}
      </article>
    )) : <p className="border border-[#D8D0C4] bg-white p-6 text-sm">Aucune commande dans cette section.</p>;
  }

  return (
    <main className="min-h-screen bg-[#F7F5F0] px-5 py-10 text-[#191919] md:px-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-sm underline">← Tableau de bord</Link>
        <section id="new-orders" className="mt-8 scroll-mt-24 border border-[#D8D0C4] bg-[#26372f] p-6 text-white sm:p-8">
          <p className="text-xs uppercase tracking-[0.18em] text-[#d7a28e]">CLOTHING BY ASMA · STUDIO</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-serif text-4xl sm:text-5xl">Commandes & livraisons</h1><p className="mt-2 text-base text-white/70">Les commandes validées diminuent le stock automatiquement. Suis ensuite chaque étape jusqu’à la livraison.</p></div><div className="text-right"><span className="font-serif text-5xl">{newOrders.length}</span><p className="text-sm text-white/70">nouvelle{newOrders.length === 1 ? "" : "s"}</p></div></div>
        </section>
        <nav className="mt-5 flex flex-wrap gap-3 text-sm"><a href="#new-orders" className="border border-[#26372f] bg-[#26372f] px-4 py-3 text-white">Nouvelles · {newOrders.length}</a><a href="#history" className="border border-[#D8D0C4] bg-white px-4 py-3">Historique · {pastOrders.length}</a><a href="#deliveries" className="border border-[#D8D0C4] bg-white px-4 py-3">En livraison · {inDelivery}</a></nav>
        <form method="get" className="mt-6 grid gap-3 border border-[#D8D0C4] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
          <label className="grid gap-1 text-sm">Du<input type="date" name="start" defaultValue={startDate?.toISOString().slice(0, 10) ?? ""} className="min-h-11 border border-[#D8D0C4] px-3" /></label>
          <label className="grid gap-1 text-sm">Au<input type="date" name="end" defaultValue={endDate?.toISOString().slice(0, 10) ?? ""} className="min-h-11 border border-[#D8D0C4] px-3" /></label>
          <label className="grid gap-1 text-sm">Statut<select name="status" defaultValue={status} className="min-h-11 border border-[#D8D0C4] bg-white px-3"><option value="">Tous les statuts</option>{VALID_STATUSES.map((value) => <option key={value} value={value}>{statusNames[value]}</option>)}</select></label>
          <label className="grid gap-1 text-sm">Paiement<select name="payment" defaultValue={payment} className="min-h-11 border border-[#D8D0C4] bg-white px-3"><option value="">Tous les moyens</option><option value="cash_on_delivery">Paiement à la livraison</option><option value="konnect">Paiement en ligne · Konnect</option></select></label>
          <div className="flex gap-2"><button type="submit" className="min-h-11 flex-1 bg-[#26372f] px-4 text-sm font-medium text-white">Filtrer</button><Link href="/admin/commandes#history" className="inline-flex min-h-11 items-center border border-[#D8D0C4] px-3 text-sm">Effacer</Link></div>
        </form>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[#D8D0C4] bg-white px-4 py-3 text-sm"><p>{orderCount ?? 0} commande{orderCount === 1 ? "" : "s"} · page {page} sur {totalPages} · 50 par page</p><div className="flex gap-2">{page > 1 && <Link href={pageHref(page - 1)} className="inline-flex min-h-10 items-center border border-[#D8D0C4] px-3 hover:border-[#26372f]">← Plus récentes</Link>}{page < totalPages && <Link href={pageHref(page + 1)} className="inline-flex min-h-10 items-center border border-[#26372f] px-3 hover:bg-[#26372f] hover:text-white">Plus anciennes →</Link>}</div></div>
        <section className="mt-8 space-y-4"><h2 className="font-serif text-3xl">À traiter</h2>{renderOrders(newOrders)}</section>
        <section id="history" className="mt-12 scroll-mt-24 space-y-4"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.16em] text-[#8C3F32]">Archives</p><h2 className="mt-2 font-serif text-3xl">Historique des commandes</h2></div><p className="text-sm text-[#191919]/60">Les anciennes commandes et leur suivi restent consultables ici.</p></div>{renderOrders(pastOrders)}</section>
        <section id="deliveries" className="mt-12 scroll-mt-24 border-t border-[#D8D0C4] pt-8"><h2 className="font-serif text-3xl">Livraisons en cours</h2><p className="mt-2 mb-4 text-sm text-[#191919]/60">Commandes expédiées, en attente de confirmation de réception.</p>{renderOrders(allOrders.filter((order) => order.status === "shipped"))}</section>
        {totalPages > 1 && <nav aria-label="Pages de l’historique" className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#D8D0C4] pt-5 text-sm"><p>Page {page} sur {totalPages}</p><div className="flex gap-2">{page > 1 && <Link href={pageHref(page - 1)} className="inline-flex min-h-11 items-center border border-[#D8D0C4] bg-white px-4">← Plus récentes</Link>}{page < totalPages && <Link href={pageHref(page + 1)} className="inline-flex min-h-11 items-center border border-[#26372f] bg-[#26372f] px-4 text-white">Plus anciennes →</Link>}</div></nav>}
      </div>
    </main>
  );
}
