"use client";

import { useState } from "react";

type Collection = { id: string; name: string; note: string; name_en: string; note_en: string; position: number; is_published: boolean };

export function CollectionManager({ initialCollections }: { initialCollections: Collection[] }) {
  const [collections, setCollections] = useState(initialCollections);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [noteEn, setNoteEn] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function addCollection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/collections", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, note, nameEn, noteEn, position: collections.length }),
      });
      const result = await response.json() as { collection?: Collection; error?: string };
      if (!response.ok || !result.collection) throw new Error(result.error ?? "Ajout impossible.");
      setCollections((current) => [...current, result.collection!]);
      setName(""); setNote(""); setNameEn(""); setNoteEn(""); setMessage("Collection ajoutée.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ajout impossible.");
    } finally { setBusy(false); }
  }

  async function save(collection: Collection) {
    const response = await fetch(`/api/admin/collections/${collection.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...collection, nameEn: collection.name_en, noteEn: collection.note_en }),
    });
    const result = await response.json() as { error?: string };
    if (!response.ok) setMessage(result.error ?? "Modification impossible.");
    else setMessage("Collection mise à jour.");
  }

  async function remove(id: string) {
    const response = await fetch(`/api/admin/collections/${id}`, { method: "DELETE" });
    if (response.ok) {
      setCollections((current) => current.filter((item) => item.id !== id));
      setMessage("Collection supprimée.");
    } else setMessage("Suppression impossible.");
  }

  return (
    <div className="space-y-7">
      <form onSubmit={addCollection} className="grid gap-4 border border-[#D8D0C4] bg-white p-5 sm:grid-cols-2">
        <label className="text-sm">Nom
          <input required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full border border-[#D8D0C4] p-3" />
        </label>
        <label className="text-sm">Description courte
          <input maxLength={160} value={note} onChange={(event) => setNote(event.target.value)} className="mt-2 w-full border border-[#D8D0C4] p-3" />
        </label>
        <label className="text-sm">Name (English)
          <input maxLength={80} value={nameEn} onChange={(event) => setNameEn(event.target.value)} className="mt-2 w-full border border-[#D8D0C4] p-3" />
        </label>
        <label className="text-sm">Short description (English)
          <input maxLength={160} value={noteEn} onChange={(event) => setNoteEn(event.target.value)} className="mt-2 w-full border border-[#D8D0C4] p-3" />
        </label>
        <button disabled={busy} className="w-fit bg-[#191919] px-5 py-3 text-sm text-white disabled:opacity-60">Ajouter la collection</button>
      </form>

      {collections.map((collection) => (
        <article key={collection.id} className="grid gap-3 border border-[#D8D0C4] bg-white p-5 sm:grid-cols-2 sm:items-end">
          <label className="text-sm">Nom
            <input value={collection.name} onChange={(event) => setCollections((current) => current.map((item) => item.id === collection.id ? { ...item, name: event.target.value } : item))} className="mt-2 w-full border border-[#D8D0C4] p-2" />
          </label>
          <label className="text-sm">Description
            <input value={collection.note} onChange={(event) => setCollections((current) => current.map((item) => item.id === collection.id ? { ...item, note: event.target.value } : item))} className="mt-2 w-full border border-[#D8D0C4] p-2" />
          </label>
          <label className="text-sm">Name (English)
            <input value={collection.name_en} onChange={(event) => setCollections((current) => current.map((item) => item.id === collection.id ? { ...item, name_en: event.target.value } : item))} className="mt-2 w-full border border-[#D8D0C4] p-2" />
          </label>
          <label className="text-sm">Description (English)
            <input value={collection.note_en} onChange={(event) => setCollections((current) => current.map((item) => item.id === collection.id ? { ...item, note_en: event.target.value } : item))} className="mt-2 w-full border border-[#D8D0C4] p-2" />
          </label>
          <label className="text-sm">Ordre
            <input type="number" min="0" value={collection.position} onChange={(event) => setCollections((current) => current.map((item) => item.id === collection.id ? { ...item, position: Number(event.target.value) } : item))} className="mt-2 w-full border border-[#D8D0C4] p-2" />
          </label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={collection.is_published} onChange={(event) => setCollections((current) => current.map((item) => item.id === collection.id ? { ...item, is_published: event.target.checked } : item))} /> Publiée</label>
          <div className="flex gap-2"><button type="button" onClick={() => void save(collection)} className="border border-[#191919] px-3 py-2 text-sm">Enregistrer</button><button type="button" onClick={() => void remove(collection.id)} className="px-2 py-2 text-sm text-red-800">Supprimer</button></div>
        </article>
      ))}
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  );
}
