"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { AVAILABLE_SIZES, type ProductVariantInput } from "@/lib/product-input";
import { normalizeProductColor } from "@/lib/product-colors";

type CollectionOption = { id: string; name: string };
type VariantColorGroup = { id: string; color: string; variants: ProductVariantInput[] };
type QueuedPhoto = { id: string; file: File; color: string | null; preview: string };
type EditableProduct = {
  id: string;
  name: string;
  slug: string;
  description: string;
  description_en: string;
  price_tnd: number | null;
  collection_id: string | null;
  is_customizable: boolean;
  is_published: boolean;
  variants: (ProductVariantInput & { id: string })[];
  images: { id: string; image_url: string | null; url?: string | null; public_url?: string | null; alt_text: string; color?: string | null }[];
};

const MIN_PHOTO_SHORT_EDGE = 390;
const MIN_PHOTO_LONG_EDGE = 450;

function makeColorGroups(variants: ProductVariantInput[]) {
  const groups = new Map<string, VariantColorGroup>();
  variants.forEach((variant) => {
    const key = variant.color.trim().toLocaleLowerCase();
    const group = groups.get(key) ?? { id: crypto.randomUUID(), color: variant.color, variants: [] };
    group.variants.push(variant);
    groups.set(key, group);
  });
  return [...groups.values()];
}

export function ProductEditor({ product, collections }: { product?: EditableProduct; collections: CollectionOption[] }) {
  const router = useRouter();
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [descriptionEn, setDescriptionEn] = useState(product?.description_en ?? "");
  const [price, setPrice] = useState(product?.price_tnd?.toString() ?? "");
  const [collectionId, setCollectionId] = useState(product?.collection_id ?? "");
  const [customizable, setCustomizable] = useState(product?.is_customizable ?? false);
  const [published, setPublished] = useState(product?.is_published ?? false);
  const [colorGroups, setColorGroups] = useState<VariantColorGroup[]>(() => makeColorGroups(product?.variants ?? []));
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [removingImageIds, setRemovingImageIds] = useState<string[]>([]);
  const savedImages = (product?.images ?? []).filter((image) => !removedImageIds.includes(image.id));
  const [photos, setPhotos] = useState<QueuedPhoto[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function updateColor(groupId: string, color: string) {
    const previousColor = colorGroups.find((group) => group.id === groupId)?.color.trim();
    setColorGroups((groups) => groups.map((group) => group.id === groupId
      ? { ...group, color, variants: group.variants.map((variant) => ({ ...variant, color })) }
      : group));
    if (previousColor) setPhotos((current) => current.map((photo) => photo.color === previousColor ? { ...photo, color: color.trim() || previousColor } : photo));
  }

  function toggleSize(groupId: string, size: string) {
    setColorGroups((groups) => groups.map((group) => {
      if (group.id !== groupId) return group;
      const exists = group.variants.some((variant) => variant.size === size);
      return {
        ...group,
        variants: exists
          ? group.variants.filter((variant) => variant.size !== size)
          : [...group.variants, { size, color: group.color, stock: 0, priceTnd: null }],
      };
    }));
  }

  function updateSizeValue(groupId: string, size: string, field: "stock" | "priceTnd", value: string) {
    setColorGroups((groups) => groups.map((group) => group.id !== groupId ? group : {
      ...group,
      variants: group.variants.map((variant) => variant.size !== size ? variant : {
        ...variant,
        [field]: field === "stock" ? (value === "" ? 0 : Number(value)) : (value === "" ? null : Number(value)),
      }),
    }));
  }

  async function queuePhotos(event: ChangeEvent<HTMLInputElement>, color: string | null) {
    const input = event.target;
    const selected = Array.from(input.files ?? []);
    input.value = "";
    if (selected.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Chaque photo doit faire 5 Mo maximum.");
      return;
    }
    try {
      const dimensions = await Promise.all(selected.map(async (file) => {
        const bitmap = await createImageBitmap(file);
        const size = { width: bitmap.width, height: bitmap.height };
        bitmap.close();
        return size;
      }));
      if (dimensions.some(({ width, height }) => Math.min(width, height) < MIN_PHOTO_SHORT_EDGE || Math.max(width, height) < MIN_PHOTO_LONG_EDGE)) {
        setError("La photo est trop petite pour la boutique. Choisis une image d’au moins 450 × 390 px.");
        return;
      }
    } catch {
      setError("Impossible de lire une photo. Essaie un fichier JPG, PNG ou WebP original.");
      return;
    }
    setError("");
    setPhotos((current) => [...current, ...selected.map((file) => ({ id: crypto.randomUUID(), file, color, preview: URL.createObjectURL(file) }))]);
  }

  async function uploadQueuedPhotos(productId: string) {
    const groups = new Map<string, QueuedPhoto[]>();
    photos.forEach((photo) => {
      const key = photo.color ?? "";
      groups.set(key, [...(groups.get(key) ?? []), photo]);
    });
    for (const [color, entries] of groups) {
      for (let offset = 0; offset < entries.length; offset += 5) {
        const form = new FormData();
        entries.slice(offset, offset + 5).forEach(({ file }) => form.append("images", file));
        form.set("color", color);
        const response = await fetch(`/api/admin/products/${productId}/images`, { method: "POST", body: form });
        if (!response.ok) {
          const result = await response.json() as { error?: string };
          return result.error ?? "Certaines photos n’ont pas pu être envoyées.";
        }
      }
    }
    return null;
  }

  async function removeSavedImage(imageId: string) {
    if (!product) return;
    setError("");
    setMessage("");
    setRemovingImageIds((current) => [...current, imageId]);
    try {
      const response = await fetch(`/api/admin/products/${product.id}/images?imageId=${encodeURIComponent(imageId)}`, { method: "DELETE" });
      const result = await response.json() as { error?: string; warning?: string };
      if (!response.ok) {
        setError(result.error ?? "Impossible de supprimer cette photo.");
        return;
      }
      setRemovedImageIds((current) => current.includes(imageId) ? current : [...current, imageId]);
      setMessage("Photo supprimée du produit.");
      if (result.warning) setError(result.warning);
    } catch {
      setError("Connexion impossible. La photo n’a pas été supprimée.");
    } finally {
      setRemovingImageIds((current) => current.filter((id) => id !== imageId));
    }
  }

  function renderSavedImage(image: EditableProduct["images"][number], alt: string) {
    const imageUrl = image.image_url ?? image.url ?? image.public_url;
    const removing = removingImageIds.includes(image.id);
    return <div key={image.id} className="relative aspect-square overflow-hidden bg-[#D8D0C4]">
      {imageUrl ? <Image src={imageUrl} alt={image.alt_text || alt} fill sizes="140px" unoptimized className="object-cover" /> : <span className="flex h-full items-center justify-center p-2 text-center text-xs text-[#191919]/60">Photo indisponible</span>}
      <button type="button" disabled={removing} aria-label={`Supprimer la photo ${image.alt_text || alt}`} onClick={() => removeSavedImage(image.id)} className="absolute inset-x-0 bottom-0 min-h-9 bg-black/75 px-2 py-1 text-xs font-medium text-white hover:bg-red-800 disabled:opacity-60">{removing ? "Suppression…" : "Supprimer"}</button>
    </div>;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const variants = colorGroups.flatMap((group) => group.variants.map((variant) => ({
        ...(variant.id ? { id: variant.id } : {}),
        size: variant.size,
        color: group.color.trim(),
        stock: variant.stock,
        priceTnd: variant.priceTnd,
      })));
      if (variants.length > 0) {
        const combinations = variants.map((variant) => `${variant.size}|${variant.color.toLocaleLowerCase()}`);
        const groupedColorKeys = colorGroups.filter((group) => group.variants.length).map((group) => group.color.trim().toLocaleLowerCase());
        if (new Set(groupedColorKeys).size !== groupedColorKeys.length || new Set(combinations).size !== combinations.length) {
          setError("Une couleur ou une combinaison taille/couleur est répétée. Regroupe toutes les tailles d’un coloris dans sa fiche.");
          setSaving(false);
          return;
        }
      }

      const payload = {
        name,
        description,
        descriptionEn,
        priceTnd: price === "" ? null : Number(price),
        collectionId: collectionId || null,
        isCustomizable: customizable,
        isPublished: published,
        variants,
      };
      const response = await fetch(product ? `/api/admin/products/${product.id}` : "/api/admin/products", {
        method: product ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json() as { error?: string; product?: { id: string; slug: string } };
      if (!response.ok || !result.product) {
        setError(result.error ?? "Impossible d’enregistrer le produit.");
        return;
      }

      if (photos.length) {
        const photoError = await uploadQueuedPhotos(result.product.id);
        if (photoError) {
          setError(`${photoError} Le produit et ses variantes sont enregistrés.`);
          if (!product) router.replace(`/admin/produits/${result.product.id}/modifier`);
          return;
        }
      }

      photos.forEach((photo) => URL.revokeObjectURL(photo.preview));
      setPhotos([]);
      if (!product) {
        setName("");
        setDescription("");
        setDescriptionEn("");
        setPrice("");
        setCollectionId("");
        setCustomizable(false);
        setPublished(false);
        setColorGroups([]);
        setMessage(published ? "Produit enregistré et publié. Tu peux en ajouter un autre." : "Produit enregistré comme brouillon. Tu peux en ajouter un autre.");
      } else {
        setMessage(published ? "Produit enregistré et publié." : "Produit enregistré comme brouillon.");
        router.refresh();
      }
    } catch {
      setError("Connexion impossible. Réessaie dans un instant.");
    } finally {
      setSaving(false);
    }
  }

  function addColor() {
    setColorGroups((groups) => [...groups, { id: crypto.randomUUID(), color: "", variants: [] }]);
  }

  function removeColor(groupId: string) {
    const group = colorGroups.find((item) => item.id === groupId);
    setColorGroups((groups) => groups.filter((item) => item.id !== groupId));
    if (group) setPhotos((current) => {
      const removed = current.filter((photo) => photo.color === group.color);
      removed.forEach((photo) => URL.revokeObjectURL(photo.preview));
      return current.filter((photo) => photo.color !== group.color);
    });
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 text-[#191919] md:px-10">
      <Link href="/admin/produits" className="text-base underline underline-offset-4">← Retour aux produits</Link>
      <p className="mt-9 text-sm uppercase tracking-[0.25em]">CLOTHING BY ASMA</p>
      <h1 className="mt-3 font-serif text-4xl font-medium sm:text-5xl">{product ? "Modifier le hoodie" : "Ajouter un hoodie"}</h1>
      {product && <p className="mt-2 text-base text-[#191919]/60">Lien boutique : /boutique/{product.slug}</p>}

      <form onSubmit={submit} className="mt-8 space-y-8 border border-[#D8D0C4] bg-white p-5 sm:p-8">
        <section className="grid gap-5 sm:grid-cols-2">
          <label className="text-base font-medium">Nom du hoodie *<input required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full border border-[#D8D0C4] p-3 font-normal" /></label>
          <label className="text-base font-medium">Prix de base (DT) *<input type="number" min="0.001" step="0.001" required={published} value={price} onChange={(event) => setPrice(event.target.value)} className="mt-2 w-full border border-[#D8D0C4] p-3 font-normal" /></label>
          <label className="text-base font-medium sm:col-span-2">Description<textarea rows={4} maxLength={4000} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2 w-full border border-[#D8D0C4] p-3 font-normal" /></label>
          <label className="text-base font-medium sm:col-span-2">Description en anglais<textarea rows={3} maxLength={4000} value={descriptionEn} onChange={(event) => setDescriptionEn(event.target.value)} className="mt-2 w-full border border-[#D8D0C4] p-3 font-normal" /></label>
          <label className="text-base font-medium">Collection<select value={collectionId} onChange={(event) => setCollectionId(event.target.value)} className="mt-2 w-full border border-[#D8D0C4] bg-white p-3 font-normal"><option value="">Sans collection</option>{collections.map((collection) => <option key={collection.id} value={collection.id}>{collection.name}</option>)}</select></label>
        </section>

        <fieldset className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D8D0C4] pb-4"><div><legend className="text-xl font-semibold">Couleurs et tailles disponibles</legend><p className="mt-1 text-base text-[#191919]/65">Chaque couleur a ses propres tailles, stocks et photos.</p></div><button type="button" onClick={addColor} className="min-h-12 bg-[#26372f] px-5 text-base font-medium text-white transition hover:bg-[#8C3F32]">+ Ajouter une couleur</button></div>

          {colorGroups.length === 0 && <p className="border border-dashed border-[#D8D0C4] p-5 text-base text-[#191919]/65">Ajoute une couleur pour configurer les tailles et le stock.</p>}

          {colorGroups.map((group, groupIndex) => (
            <section key={group.id} className="space-y-5 border border-[#D8D0C4] bg-[#faf9f6] p-5 sm:p-6">
              <div className="flex flex-wrap items-end gap-4">
                <label className="flex-1 text-base font-semibold">Couleur {groupIndex + 1}<input required maxLength={48} value={group.color} onChange={(event) => updateColor(group.id, event.target.value)} placeholder="Ex. Gris chiné" className="mt-2 w-full border border-[#D8D0C4] bg-white p-3 font-normal" /></label>
                <button type="button" onClick={() => removeColor(group.id)} className="min-h-12 px-4 text-base text-red-800 underline underline-offset-4">Supprimer cette couleur</button>
              </div>

              <div><p className="text-base font-semibold">Tailles vendues dans cette couleur</p><div className="mt-3 flex flex-wrap gap-2">{AVAILABLE_SIZES.map((size) => {
                const active = group.variants.some((variant) => variant.size === size);
                return <button key={size} type="button" aria-pressed={active} onClick={() => toggleSize(group.id, size)} className={`min-h-12 min-w-14 border px-4 text-base font-medium transition ${active ? "border-[#26372f] bg-[#26372f] text-white" : "border-[#191919]/25 bg-white hover:border-[#26372f]"}`}>{size}</button>;
              })}</div></div>

              {group.variants.length > 0 && <div className="space-y-3">{group.variants.map((variant) => <div key={`${group.id}-${variant.size}`} className="grid items-end gap-3 border-t border-[#D8D0C4] pt-3 sm:grid-cols-[0.7fr_1fr_1fr_auto]"><div><span className="text-sm text-[#191919]/60">Taille</span><p className="mt-1 text-lg font-semibold">{variant.size}</p></div><label className="text-sm">Stock<input type="number" min="0" step="1" required value={variant.stock} onChange={(event) => updateSizeValue(group.id, variant.size, "stock", event.target.value)} className="mt-1 w-full border border-[#D8D0C4] bg-white p-3 text-base" /></label><label className="text-sm">Prix spécial (DT)<input type="number" min="0.001" step="0.001" value={variant.priceTnd ?? ""} onChange={(event) => updateSizeValue(group.id, variant.size, "priceTnd", event.target.value)} placeholder={price || "Prix de base"} className="mt-1 w-full border border-[#D8D0C4] bg-white p-3 text-base" /></label><button type="button" onClick={() => toggleSize(group.id, variant.size)} className="min-h-12 px-3 text-base text-red-800 underline underline-offset-4">Retirer</button></div>)}</div>}

              <label className="block border-t border-[#D8D0C4] pt-4 text-base font-semibold">Photos de cette couleur<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={!group.color.trim() || group.variants.length === 0} onChange={(event) => queuePhotos(event, group.color.trim())} className="mt-2 block w-full border border-[#D8D0C4] bg-white p-3 text-base font-normal disabled:opacity-50" /><span className="mt-1 block text-sm font-normal text-[#191919]/60">JPG, PNG ou WebP, au moins 450 × 390 px et 5 Mo max. Le fichier original est conservé sans compression.</span></label>
              {savedImages.some((image) => normalizeProductColor(image.color) === normalizeProductColor(group.color)) && <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{savedImages.filter((image) => normalizeProductColor(image.color) === normalizeProductColor(group.color)).map((image) => renderSavedImage(image, `${product?.name ?? name} ${group.color}`))}</div>}
            </section>
          ))}
        </fieldset>

        <section className="space-y-3 border border-[#D8D0C4] p-5">
          <div><h2 className="text-xl font-semibold">Photos communes à toutes les couleurs</h2><p className="mt-1 text-base text-[#191919]/65">Ajoute une photo portée ou une photo qui convient à tous les coloris. JPG, PNG ou WebP, au moins 450 × 390 px et 5 Mo max ; le fichier original est conservé sans compression.</p></div>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => queuePhotos(event, null)} className="block w-full border border-[#D8D0C4] bg-white p-3 text-base" />
          {savedImages.some((image) => !normalizeProductColor(image.color)) && <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{savedImages.filter((image) => !normalizeProductColor(image.color)).map((image) => renderSavedImage(image, product?.name ?? name))}</div>}
        </section>

        {photos.length > 0 && <section className="border border-[#D8D0C4] bg-[#f7f5f0] p-4"><h2 className="text-base font-semibold">Photos à envoyer ({photos.length})</h2><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{photos.map((photo) => <div key={photo.id} className="relative aspect-square overflow-hidden bg-[#D8D0C4]"><Image src={photo.preview} alt={photo.file.name} fill sizes="180px" className="object-cover" /><span className="absolute inset-x-0 bottom-0 truncate bg-black/65 px-2 py-1 text-xs text-white">{photo.color || "Toutes les couleurs"}</span><button type="button" aria-label={`Retirer ${photo.file.name}`} onClick={() => { URL.revokeObjectURL(photo.preview); setPhotos((current) => current.filter((item) => item.id !== photo.id)); }} className="absolute right-1 top-1 rounded-full bg-white px-2 py-1 text-sm text-red-800">×</button></div>)}</div></section>}

        <div className="border border-[#D8D0C4] bg-[#f7f5f0] p-4"><label className="flex items-center gap-3 text-base font-medium"><input type="checkbox" checked={customizable} onChange={(event) => setCustomizable(event.target.checked)} className="h-5 w-5" /> Hoodie vierge disponible à la personnalisation</label><p className="mt-2 pl-8 text-sm text-[#191919]/60">Coche uniquement pour un hoodie vierge : il reste commandable normalement et apparaît aussi dans le configurateur. Les autres produits ne peuvent pas ?tre personnalis?s par le client.</p></div>
        <label className="flex items-center gap-3 text-base"><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} className="h-5 w-5" /> Publier dans la boutique</label>

        {error && <p role="alert" className="border border-red-200 bg-red-50 p-4 text-base text-red-800">{error}</p>}
        {message && <p role="status" className="border border-green-200 bg-green-50 p-4 text-base text-green-800">{message}</p>}
        <button type="submit" disabled={saving} className="min-h-14 w-full bg-[#26372f] p-4 text-base font-semibold text-white transition hover:bg-[#8C3F32] disabled:opacity-50">{saving ? "Enregistrement en cours…" : "Enregistrer le hoodie"}</button>
      </form>
    </div>
  );
}
