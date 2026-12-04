"use client";

import { useState } from "react";

export function InventoryControl({ variantId, initialStock }: { variantId: string; initialStock: number }) {
  const [stock, setStock] = useState(initialStock);
  const [draft, setDraft] = useState(String(initialStock));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(nextStock: number) {
    if (!Number.isInteger(nextStock) || nextStock < 0 || nextStock > 100000) {
      setError("Saisis un entier de 0 à 100 000.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/variants/${variantId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: nextStock }),
      });
      const result = await response.json() as { stock?: number; error?: string };
      if (!response.ok || typeof result.stock !== "number") {
        setError(result.error ?? "Mise à jour impossible.");
        return;
      }
      setStock(result.stock);
      setDraft(String(result.stock));
    } catch {
      setError("Connexion impossible. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="flex flex-wrap items-center gap-2">
    <span className={`min-w-20 text-sm font-medium ${stock === 0 ? "text-red-800" : "text-[#26372f]"}`}>{stock === 0 ? "Épuisé" : `${stock} en stock`}</span>
    <button type="button" aria-label="Diminuer le stock" disabled={busy || stock === 0} onClick={() => void save(stock - 1)} className="h-10 w-10 border border-[#D8D0C4] text-lg disabled:opacity-40">−</button>
    <button type="button" aria-label="Augmenter le stock" disabled={busy || stock >= 100000} onClick={() => void save(stock + 1)} className="h-10 w-10 border border-[#D8D0C4] text-lg disabled:opacity-40">+</button>
    <input aria-label="Nouveau stock" type="number" min="0" max="100000" step="1" value={draft} disabled={busy} onChange={(event) => setDraft(event.target.value)} className="h-10 w-20 border border-[#D8D0C4] px-2" />
    <button type="button" disabled={busy} onClick={() => void save(Number(draft))} className="h-10 border border-[#191919] px-3 text-sm disabled:opacity-40">Enregistrer</button>
    {stock > 0 && <button type="button" disabled={busy} onClick={() => void save(0)} className="h-10 text-sm text-red-800 underline disabled:opacity-40">Épuiser</button>}
    {error && <span role="alert" className="w-full text-xs text-red-800">{error}</span>}
  </div>;
}
