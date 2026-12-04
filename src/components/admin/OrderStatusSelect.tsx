"use client";

import { useState } from "react";

const choices = [
  ["new", "Nouvelle"],
  ["confirmed", "Confirmée"],
  ["preparing", "En préparation"],
  ["shipped", "Expédiée"],
  ["delivered", "Livrée"],
  ["cancelled", "Annulée"],
] as const;

export function OrderStatusSelect({ orderId, initialStatus, paymentPending = false }: { orderId: string; initialStatus: string; paymentPending?: boolean }) {
  const [status, setStatus] = useState(initialStatus);
  const [saving, setSaving] = useState(false);
  const transitions: Record<string, string[]> = {
    new: paymentPending ? ["cancelled"] : ["confirmed", "cancelled"],
    confirmed: ["preparing", "cancelled"],
    preparing: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: [],
  };
  async function update(value: string) {
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: value }),
      });
      if (response.ok) setStatus(value);
    } finally { setSaving(false); }
  }
  return <select aria-label="Statut de commande" disabled={saving} value={status} onChange={(event) => void update(event.target.value)} className="border border-[#D8D0C4] bg-white px-3 py-2 text-sm">{choices.filter(([key]) => key === status || transitions[status]?.includes(key)).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>;
}
