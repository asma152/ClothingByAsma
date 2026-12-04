"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ProductDeleteButton({ productId, productName }: { productId: string; productName: string }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function removeProduct() {
    if (!window.confirm(`Supprimer définitivement « ${productName} » et ses photos ?`)) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/products/${productId}`, { method: "DELETE" });
      const result = await response.json() as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Le produit n’a pas pu être supprimé.");
        return;
      }
      router.refresh();
    } catch {
      setError("Connexion impossible. Réessaie.");
    } finally {
      setDeleting(false);
    }
  }

  return <div className="flex flex-col items-end gap-1"><button type="button" disabled={deleting} onClick={() => void removeProduct()} className="min-h-11 border border-red-800 px-4 py-2 text-base text-red-800 transition hover:bg-red-800 hover:text-white disabled:opacity-50">{deleting ? "Suppression…" : "Supprimer"}</button>{error && <span role="alert" className="max-w-56 text-right text-sm text-red-800">{error}</span>}</div>;
}
