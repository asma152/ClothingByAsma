"use client";

import { useState } from "react";

const choices = [["new", "Nouvelle"], ["contacted", "Contactée"], ["quoted", "Devis envoyé"], ["closed", "Terminée"]] as const;

export function QuoteStatusSelect({ requestId, initialStatus }: { requestId: string; initialStatus: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState(false);
  async function update(value: string) {
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/quotes/${requestId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: value }),
      });
      if (response.ok) setStatus(value);
    } finally { setSaving(false); }
  }
  return <select aria-label="Statut de la demande" disabled={saving} value={status} onChange={(event) => void update(event.target.value)} className="border border-[#D8D0C4] bg-white px-3 py-2 text-sm">{choices.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>;
}
