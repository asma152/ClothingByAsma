"use client";

import { useState } from "react";

const choices = [["new", "Nouveau"], ["in_progress", "En cours"], ["resolved", "Traité"]] as const;

export function CustomerMessageStatus({ id, initialStatus }: { id: string; initialStatus: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function update(value: string) {
    setSaving(true); setError("");
    try {
      const response = await fetch(`/api/admin/customer-messages/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: value }) });
      if (!response.ok) throw new Error();
      setStatus(value);
    } catch { setError("Enregistrement impossible."); }
    finally { setSaving(false); }
  }
  return <div className="text-right"><label className="grid gap-1 text-xs text-[#191919]/60">Suivi<select aria-label="Statut du message" disabled={saving} value={status} onChange={(event) => void update(event.target.value)} className="min-h-10 border border-[#D8D0C4] bg-white px-3 text-sm text-[#191919]">{choices.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>{error && <p role="alert" className="mt-1 text-xs text-[#8C3F32]">{error}</p>}</div>;
}
