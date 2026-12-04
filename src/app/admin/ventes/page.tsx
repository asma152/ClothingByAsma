import Link from "next/link";
import { connection } from "next/server";
import { requireAdminPage } from "@/lib/admin";

const PAGE_SIZE = 1000;
const PERIODS = [
  { id: "7d", label: "7 jours" },
  { id: "30d", label: "30 jours" },
  { id: "90d", label: "90 jours" },
  { id: "all", label: "Tout l’historique" },
] as const;
type Period = (typeof PERIODS)[number]["id"];

async function fetchAllPages<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}

function money(value: number) {
  return `${value.toFixed(3)} DT`;
}

function percent(value: number) {
  return `${value.toFixed(1)} %`;
}

function changePercent(current: number, previous: number) {
  if (previous === 0) return current === 0 ? "0 %" : "Nouveau";
  const change = ((current - previous) / previous) * 100;
  return `${change > 0 ? "+" : ""}${change.toFixed(1)} %`;
}

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function receivedAt(order: OrderRow, deliveryHistory: Map<string, string>) {
  if (order.status === "cancelled") return null;
  if (order.payment_method === "konnect" && order.payment_status === "paid") {
    return order.payment_paid_at ?? order.created_at;
  }
  if (order.payment_method === "cash_on_delivery" && order.status === "delivered") {
    return deliveryHistory.get(order.id) ?? order.updated_at ?? order.created_at;
  }
  return null;
}

type OrderRow = {
  id: string;
  public_reference: string;
  status: string;
  payment_method: string;
  payment_status: string;
  subtotal_tnd: number;
  delivery_fee_tnd: number;
  total_tnd: number;
  created_at: string;
  updated_at: string;
  payment_paid_at: string | null;
};

type OrderItemRow = { order_id: string; product_name: string; quantity: number; line_total_tnd: number };
type HistoryRow = { order_id: string; to_status: string; changed_at: string };

export default async function AdminSalesPage({ searchParams }: { searchParams: Promise<{ period?: string | string[] }> }) {
  await connection();
  const { supabase } = await requireAdminPage();
  const query = await searchParams;
  const requestedPeriod = Array.isArray(query.period) ? query.period[0] : query.period;
  const period: Period = PERIODS.some((item) => item.id === requestedPeriod) ? requestedPeriod as Period : "30d";

  let orders: OrderRow[];
  let items: OrderItemRow[];
  let history: HistoryRow[];
  try {
    [orders, items, history] = await Promise.all([
      fetchAllPages((from, to) => supabase.from("orders").select("id, public_reference, status, payment_method, payment_status, subtotal_tnd, delivery_fee_tnd, total_tnd, created_at, updated_at, payment_paid_at").order("created_at", { ascending: true }).range(from, to)),
      fetchAllPages((from, to) => supabase.from("order_items").select("order_id, product_name, quantity, line_total_tnd").range(from, to)),
      fetchAllPages((from, to) => supabase.from("order_status_history").select("order_id, to_status, changed_at").eq("to_status", "delivered").order("changed_at", { ascending: true }).range(from, to)),
    ]);
  } catch (error) {
    console.error("Admin sales report query failed:", error instanceof Error ? error.message : "unknown error");
    return <ReportError />;
  }

  const now = new Date();
  const today = startOfUtcDay(now);
  const earliest = orders.length ? new Date(orders[0].created_at) : today;
  let start: Date;
  let previousStart: Date | null;
  let previousEnd: Date | null;
  if (period === "all") {
    start = earliest;
    previousStart = null;
    previousEnd = null;
  } else {
    const days = Number.parseInt(period, 10);
    start = new Date(today);
    start.setUTCDate(start.getUTCDate() - days + 1);
    previousEnd = new Date(start);
    previousStart = new Date(start);
    previousStart.setUTCDate(previousStart.getUTCDate() - days);
  }
  const startIso = start.toISOString();
  const currentOrders = orders.filter((order) => order.created_at >= startIso);
  const previousOrders = previousStart && previousEnd
    ? orders.filter((order) => order.created_at >= previousStart!.toISOString() && order.created_at < previousEnd!.toISOString())
    : [];
  const deliveredAt = new Map<string, string>();
  history.forEach((event) => deliveredAt.set(event.order_id, event.changed_at));
  const allReceived = orders.flatMap((order) => {
    const at = receivedAt(order, deliveredAt);
    return at ? [{ order, at }] : [];
  });

  function summarize(orderRows: OrderRow[], received: { order: OrderRow; at: string }[]) {
    const turnover = received.reduce((sum, row) => sum + Number(row.order.total_tnd), 0);
    const cancelled = orderRows.filter((order) => order.status === "cancelled").length;
    return {
      turnover,
      sales: received.length,
      average: received.length ? turnover / received.length : 0,
      cancelled,
      cancellationRate: orderRows.length ? (cancelled / orderRows.length) * 100 : 0,
      received,
    };
  }

  const within = (rows: { order: OrderRow; at: string }[], from: Date, to?: Date) => rows.filter(({ at }) => at >= from.toISOString() && (!to || at < to.toISOString()));
  const current = summarize(currentOrders, period === "all" ? allReceived : within(allReceived, start, now));
  const previous = summarize(previousOrders, previousStart && previousEnd ? within(allReceived, previousStart, previousEnd) : []);
  const currentIds = new Set(current.received.map(({ order }) => order.id));
  const productSales = new Map<string, { quantity: number; revenue: number }>();
  for (const item of items) {
    if (!currentIds.has(item.order_id)) continue;
    const entry = productSales.get(item.product_name) ?? { quantity: 0, revenue: 0 };
    entry.quantity += Number(item.quantity);
    entry.revenue += Number(item.line_total_tnd);
    productSales.set(item.product_name, entry);
  }
  const topProducts = [...productSales.entries()].sort((a, b) => b[1].quantity - a[1].quantity).slice(0, 5);
  const totalUnits = [...productSales.values()].reduce((sum, product) => sum + product.quantity, 0);
  const statusLabels: Record<string, string> = {
    new: "Nouvelles",
    confirmed: "Confirmées",
    preparing: "En préparation",
    shipped: "En livraison",
    delivered: "Livrées",
    cancelled: "Annulées",
  };
  const statusCounts = ["new", "confirmed", "preparing", "shipped", "delivered", "cancelled"]
    .map((status) => ({ status, count: currentOrders.filter((order) => order.status === status).length }))
    .filter((entry) => entry.count > 0);

  const bucketDays = period === "7d" ? 1 : period === "30d" ? 3 : period === "90d" ? 7 : 30;
  const chartStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  chartStart.setUTCMonth(chartStart.getUTCMonth() - 11);
  if (period === "all" && start > chartStart) {
    chartStart.setTime(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  }
  const bucketCount = period === "all"
    ? Math.min(12, Math.max(1, (now.getUTCFullYear() - chartStart.getUTCFullYear()) * 12 + now.getUTCMonth() - chartStart.getUTCMonth() + 1))
    : Math.ceil(Number.parseInt(period, 10) / bucketDays);
  const actualBucketDays = period === "all" ? null : bucketDays;
  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const from = new Date(period === "all" ? chartStart : start);
    const to = new Date(period === "all" ? chartStart : start);
    if (actualBucketDays) {
      from.setUTCDate(from.getUTCDate() + index * actualBucketDays);
      to.setUTCDate(to.getUTCDate() + (index + 1) * actualBucketDays);
    } else {
      from.setUTCMonth(from.getUTCMonth() + index);
      to.setUTCMonth(to.getUTCMonth() + 1);
    }
    const amount = current.received
      .filter((row) => row.at >= from.toISOString() && row.at < to.toISOString())
      .reduce((sum, row) => sum + Number(row.order.total_tnd), 0);
    return {
      label: period === "all"
        ? from.toLocaleDateString("fr-TN", { month: "short", year: "2-digit", timeZone: "UTC" })
        : from.toLocaleDateString("fr-TN", { day: "2-digit", month: "short", timeZone: "UTC" }),
      amount,
    };
  });
  const chartMax = Math.max(...buckets.map((bucket) => bucket.amount), 1);
  const periodLabel = PERIODS.find((item) => item.id === period)?.label ?? "30 jours";

  return (
    <main className="min-h-screen bg-[#F7F5F0] px-5 py-10 text-[#191919] md:px-10">
      <div className="mx-auto max-w-7xl">
        <Link href="/admin" className="text-sm underline">← Tableau de bord</Link>
        <header className="mt-8 flex flex-wrap items-end justify-between gap-5 border-b border-[#D8D0C4] pb-6">
          <div><p className="text-xs uppercase tracking-[0.2em] text-[#8C3F32]">CLOTHING BY ASMA · STUDIO</p><h1 className="mt-3 font-serif text-4xl sm:text-5xl">Ventes & statistiques</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#191919]/65">Suivi des encaissements confirmés, commandes, produits et évolution sur toute la période.</p></div>
          <Link href="/admin/commandes#history" className="inline-flex min-h-11 items-center border border-[#26372f] px-4 text-sm font-medium hover:bg-[#26372f] hover:text-white">Consulter les commandes et leur historique →</Link>
        </header>

        <nav aria-label="Période des statistiques" className="mt-6 flex flex-wrap gap-2">
          {PERIODS.map((item) => <Link key={item.id} aria-current={period === item.id ? "page" : undefined} href={`/admin/ventes?period=${item.id}`} className={`inline-flex min-h-11 items-center border px-4 text-sm ${period === item.id ? "border-[#26372f] bg-[#26372f] text-white" : "border-[#D8D0C4] bg-white hover:border-[#26372f]"}`}>{item.label}</Link>)}
        </nav>

        <section aria-label={`Indicateurs pour ${periodLabel}`} className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Metric title="Encaissements confirmés" value={money(current.turnover)} detail={period === "all" ? "Depuis la première commande" : `${changePercent(current.turnover, previous.turnover)} vs période précédente`} />
          <Metric title="Ventes encaissées" value={current.sales.toString()} detail={period === "all" ? "Commandes payées ou livrées" : `${changePercent(current.sales, previous.sales)} vs période précédente`} />
          <Metric title="Panier moyen encaissé" value={money(current.average)} detail="Montant total, livraison incluse" />
          <Metric title="Taux d’annulation" value={percent(current.cancellationRate)} detail={`${current.cancelled} commande${current.cancelled === 1 ? "" : "s"} annulée${current.cancelled === 1 ? "" : "s"} sur ${currentOrders.length}`} />
        </section>

        <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
          <section className="border border-[#D8D0C4] bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.16em] text-[#8C3F32]">Encaissements confirmés</p><h2 className="mt-2 font-serif text-2xl">Évolution · {periodLabel}</h2></div><p className="text-xs text-[#191919]/55">DT · par période</p></div>
            <div className="mt-7 flex h-56 items-end gap-2 border-b border-[#D8D0C4] pb-2 sm:gap-3" role="img" aria-label={`Graphique des encaissements confirmés pour ${periodLabel}`}>
              {buckets.map((bucket, index) => <div key={`${bucket.label}-${index}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" title={`${bucket.label} : ${money(bucket.amount)}`}><div className="w-full max-w-12 bg-[#26372f] transition-all" style={{ height: `${Math.max(bucket.amount ? 5 : 0, (bucket.amount / chartMax) * 100)}%` }} /><span className="max-w-full truncate text-[10px] text-[#191919]/60 sm:text-xs">{bucket.label}</span></div>)}
            </div>
          </section>

          <section className="border border-[#D8D0C4] bg-white p-5 sm:p-7">
            <p className="text-xs uppercase tracking-[0.16em] text-[#8C3F32]">Commandes reçues</p><h2 className="mt-2 font-serif text-2xl">Répartition par statut</h2>
            {currentOrders.length ? <div className="mt-6 space-y-4">{statusCounts.map(({ status, count }) => <div key={status}><div className="mb-1 flex justify-between gap-3 text-sm"><span>{statusLabels[status]}</span><span className="font-medium">{count} · {percent((count / currentOrders.length) * 100)}</span></div><div className="h-2 bg-[#eeeae3]"><div className={`h-full ${status === "cancelled" ? "bg-[#8C3F32]" : "bg-[#26372f]"}`} style={{ width: `${(count / currentOrders.length) * 100}%` }} /></div></div>)}</div> : <p className="mt-6 text-sm text-[#191919]/60">Aucune commande sur cette période.</p>}
            <p className="mt-6 border-t border-[#D8D0C4] pt-4 text-sm text-[#191919]/60">{currentOrders.length} commande{currentOrders.length === 1 ? "" : "s"} créée{currentOrders.length === 1 ? "" : "s"} sur la période.</p>
          </section>
        </div>

        <section className="mt-5 border border-[#D8D0C4] bg-white p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs uppercase tracking-[0.16em] text-[#8C3F32]">Articles vendus dans les commandes encaissées</p><h2 className="mt-2 font-serif text-2xl">Meilleures ventes</h2></div><p className="text-sm text-[#191919]/60">{totalUnits} article{totalUnits === 1 ? "" : "s"} · leur part du volume vendu</p></div>
          {topProducts.length ? <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[540px] text-left text-sm"><thead><tr className="border-b border-[#D8D0C4] text-xs uppercase tracking-wide text-[#191919]/55"><th className="pb-3 pr-4 font-medium">Produit</th><th className="pb-3 pr-4 font-medium">Quantité</th><th className="pb-3 pr-4 font-medium">Part des articles</th><th className="pb-3 text-right font-medium">Ventes produit</th></tr></thead><tbody>{topProducts.map(([name, product]) => <tr key={name} className="border-b border-[#D8D0C4]/70"><td className="py-4 pr-4 font-medium">{name}</td><td className="py-4 pr-4">{product.quantity}</td><td className="py-4 pr-4"><div className="flex items-center gap-3"><div className="h-2 w-28 bg-[#eeeae3]"><div className="h-full bg-[#26372f]" style={{ width: `${totalUnits ? (product.quantity / totalUnits) * 100 : 0}%` }} /></div>{percent(totalUnits ? (product.quantity / totalUnits) * 100 : 0)}</div></td><td className="py-4 text-right">{money(product.revenue)}</td></tr>)}</tbody></table></div> : <p className="mt-6 text-sm text-[#191919]/60">Aucun article encaissé sur cette période.</p>}
        </section>

        <p className="mt-5 text-xs leading-5 text-[#191919]/55">Calcul : paiement Konnect confirmé, ou commande à la livraison marquée « livrée ». Les dates utilisent le paiement confirmé ou l’horodatage de livraison enregistré. Les commandes annulées sont exclues des encaissements. Le chiffre inclut les frais de livraison; les produits les excluent. Les remboursements traités hors du site doivent être rapprochés séparément.</p>
      </div>
    </main>
  );
}

function Metric({ title, value, detail }: { title: string; value: string; detail: string }) {
  return <article className="border border-[#D8D0C4] bg-white p-5"><p className="text-sm text-[#191919]/60">{title}</p><p className="mt-3 font-serif text-3xl sm:text-4xl">{value}</p><p className="mt-3 text-xs text-[#191919]/55">{detail}</p></article>;
}

function ReportError() {
  return <main className="min-h-screen bg-[#F7F5F0] px-5 py-10 text-[#191919] md:px-10"><div className="mx-auto max-w-3xl"><Link href="/admin" className="text-sm underline">← Tableau de bord</Link><h1 className="mt-8 font-serif text-4xl">Ventes & statistiques</h1><p className="mt-5 border border-[#8C3F32]/30 bg-white p-5 text-sm leading-6">Les données de ventes ne sont pas disponibles pour le moment. Vérifie les accès aux tables des commandes, articles et historique des statuts dans Supabase.</p></div></main>;
}
