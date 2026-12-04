"use client";

import { useState, type FormEvent } from "react";

export function CustomerMessageForm() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (data.get("website")) return;
    setBusy(true); setResult(""); setError("");
    try {
      const response = await fetch("/api/customer-messages", { method: "POST", body: data });
      const body = await response.json() as { error?: string };
      if (!response.ok) { setError(body.error ?? "Ton message n’a pas pu être envoyé."); return; }
      setResult("Message envoyé. La boutique te répondra dès que possible.");
      form.reset();
    } catch {
      setError("Connexion impossible. Réessaie dans un instant.");
    } finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="mt-10 space-y-5 border border-[#D8D0C4] bg-white p-6 sm:p-8">
    <div><p className="text-xs uppercase tracking-[0.18em] text-[#A34030]">Service client</p><h2 className="mt-2 font-serif text-3xl">Une question ou une réclamation ?</h2><p className="mt-2 text-sm leading-6 text-[#191919]/65">Envoie-nous ton message. Pour une commande, indique sa référence afin que nous puissions la retrouver.</p></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1.5 text-sm">Nom<input required name="name" minLength={2} maxLength={100} autoComplete="name" className="min-h-11 border border-[#D8D0C4] px-3" /></label>
      <label className="grid gap-1.5 text-sm">Téléphone<input required name="phone" type="tel" minLength={8} maxLength={30} autoComplete="tel" className="min-h-11 border border-[#D8D0C4] px-3" /></label>
      <label className="grid gap-1.5 text-sm">E-mail (facultatif)<input name="email" type="email" maxLength={254} autoComplete="email" className="min-h-11 border border-[#D8D0C4] px-3" /></label>
      <label className="grid gap-1.5 text-sm">Sujet<select name="topic" defaultValue="order" className="min-h-11 border border-[#D8D0C4] bg-white px-3"><option value="order">Question sur une commande</option><option value="return">Échange ou retour</option><option value="complaint">Réclamation</option><option value="other">Autre demande</option></select></label>
      <label className="grid gap-1.5 text-sm sm:col-span-2">Référence de commande (facultatif)<input name="reference" maxLength={80} className="min-h-11 border border-[#D8D0C4] px-3" /></label>
      <label className="grid gap-1.5 text-sm sm:col-span-2">Ton message<textarea required name="message" minLength={10} maxLength={3000} rows={5} className="border border-[#D8D0C4] px-3 py-2" /></label>
      <label aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">Ne pas remplir<input name="website" tabIndex={-1} autoComplete="off" /></label>
    </div>
    {result && <p role="status" className="border border-green-800/20 bg-green-50 p-3 text-sm text-green-900">{result}</p>}
    {error && <p role="alert" className="border border-[#A34030]/25 bg-[#fff8f4] p-3 text-sm text-[#A34030]">{error}</p>}
    <button disabled={busy} className="min-h-12 bg-[#23352E] px-6 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Envoi…" : "Envoyer mon message"}</button>
  </form>;
}
