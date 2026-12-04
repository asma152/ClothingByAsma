"use client";

import { useState, type FormEvent } from "react";
import type { SiteSettings } from "@/lib/store-data";

const textFields = [
  ["announcement", "Bandeau supérieur"],
  ["announcement_en", "Announcement bar (English)"],
  ["hero_eyebrow", "Petit titre du hero"],
  ["hero_eyebrow_en", "Hero eyebrow (English)"],
  ["hero_title", "Titre principal"],
  ["hero_title_en", "Hero title (English)"],
  ["hero_tagline", "Signature"],
  ["hero_tagline_en", "Tagline (English)"],
  ["hero_description", "Description"],
  ["hero_description_en", "Description (English)"],
  ["primary_cta", "Bouton boutique"],
  ["primary_cta_en", "Shop button (English)"],
  ["custom_cta", "Bouton personnalisation"],
  ["custom_cta_en", "Customization button (English)"],
] as const;

export function HomepageSettingsForm({ initial }: { initial: SiteSettings }) {
  const [settings, setSettings] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setMessage("");
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const result = await response.json() as { error?: string };
      setMessage(response.ok ? "Réglages enregistrés." : result.error ?? "Enregistrement impossible.");
    } catch { setMessage("Connexion impossible."); }
    finally { setSaving(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-5 border border-[#D8D0C4] bg-white p-5 md:p-8">
      {textFields.map(([field, label]) => (
        <label key={field} className="block text-sm font-medium">{label}
          <input value={settings[field]} maxLength={300} onChange={(event) => setSettings((current) => ({ ...current, [field]: event.target.value }))} className="mt-2 w-full border border-[#D8D0C4] p-3 font-normal" />
        </label>
      ))}
      <label className="block text-sm font-medium">Frais de livraison (DT)
        <input type="number" min="0" max="1000" step="0.001" value={settings.delivery_fee_tnd} onChange={(event) => setSettings((current) => ({ ...current, delivery_fee_tnd: Number(event.target.value) }))} className="mt-2 w-full border border-[#D8D0C4] p-3 font-normal" />
      </label>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={settings.delivery_fee_confirmed} onChange={(event) => setSettings((current) => ({ ...current, delivery_fee_confirmed: event.target.checked }))} className="mt-1" /><span>Je confirme ce tarif de livraison (coche aussi pour confirmer la livraison gratuite). Le checkout reste fermé tant que ce choix n’est pas confirmé.</span></label>
      {message && <p role="status" className="text-sm">{message}</p>}
      <button disabled={saving} className="w-full bg-[#191919] p-4 text-white disabled:opacity-60">{saving ? "Enregistrement…" : "Enregistrer les réglages"}</button>
    </form>
  );
}
