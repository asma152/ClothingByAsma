import Link from "next/link";
import { CustomerMessageStatus } from "@/components/admin/CustomerMessageStatus";
import { requireAdminPage } from "@/lib/admin";

const topics: Record<string, string> = { order: "Commande", return: "Échange / retour", complaint: "Réclamation", other: "Autre" };

export default async function AdminMessagesPage() {
  const { supabase } = await requireAdminPage();
  const { data: messages, error } = await supabase.from("customer_messages").select("id, customer_name, phone, email, topic, order_reference, message, status, created_at").order("created_at", { ascending: false }).limit(200);
  return <main className="min-h-screen bg-[#F7F5F0] px-5 py-10 text-[#191919] md:px-10"><div className="mx-auto max-w-6xl">
    <Link href="/admin" className="text-sm underline">← Tableau de bord</Link>
    <header className="mt-8 border-b border-[#D8D0C4] pb-6"><p className="text-xs uppercase tracking-[0.18em] text-[#8C3F32]">Service client · boîte de réception</p><h1 className="mt-2 font-serif text-4xl sm:text-5xl">Messages & réclamations</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-[#191919]/65">Les clientes peuvent envoyer une question, une demande de retour ou une réclamation depuis la page Contact. Mets à jour le suivi après ta réponse.</p></header>
    {error ? <p className="mt-6 border border-[#8C3F32]/30 bg-[#fff8f4] p-5 text-sm">Applique la migration <strong>202610170001_customer_messages.sql</strong> dans Supabase pour activer cette boîte de réception.</p> : <section className="mt-7 space-y-4">{messages?.length ? messages.map((message) => <article key={message.id} className={`border bg-white p-5 sm:p-7 ${message.status === "new" ? "border-[#8C3F32]/40" : "border-[#D8D0C4]"}`}>
      <header className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs uppercase tracking-wide text-[#191919]/55">{new Date(message.created_at).toLocaleString("fr-TN")} · {topics[message.topic] ?? message.topic}</p><h2 className="mt-2 text-xl font-semibold">{message.customer_name}</h2><p className="mt-1 text-sm">{message.phone}{message.email ? ` · ${message.email}` : ""}</p></div><CustomerMessageStatus id={message.id} initialStatus={message.status} /></header>
      {message.order_reference && <p className="mt-4 text-sm"><strong>Référence commande :</strong> {message.order_reference}</p>}<p className="mt-4 whitespace-pre-wrap border-t border-[#D8D0C4] pt-4 text-sm leading-6">{message.message}</p><div className="mt-4 flex flex-wrap gap-3 text-sm"><a className="underline" href={`tel:${message.phone.replace(/[^+\d]/g, "")}`}>Appeler</a>{message.email && <a className="underline" href={`mailto:${message.email}`}>Envoyer un e-mail</a>}</div>
    </article>) : <p className="border border-[#D8D0C4] bg-white p-6 text-sm">Aucun message reçu pour le moment.</p>}</section>}
  </div></main>;
}
