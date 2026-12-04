export const AVAILABLE_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

export type ProductVariantInput = {
  id?: string;
  size: string;
  color: string;
  stock: number;
  priceTnd: number | null;
};

export type ProductInput = {
  id?: string;
  name: string;
  description: string;
  descriptionEn: string;
  priceTnd: number | null;
  collectionId: string | null;
  isCustomizable: boolean;
  isPublished: boolean;
  variants: ProductVariantInput[];
};

export function parseProductInput(value: unknown): ProductInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const description =
    typeof raw.description === "string" ? raw.description.trim() : "";
  const descriptionEn =
    typeof raw.descriptionEn === "string" ? raw.descriptionEn.trim() : "";
  const price = raw.priceTnd;
  const priceTnd =
    price === null || price === "" || price === undefined ? null : Number(price);
  const isPublished = raw.isPublished === true;

  if (!name || name.length > 120 || description.length > 4000 || descriptionEn.length > 4000) return null;
  if (priceTnd !== null && (!Number.isFinite(priceTnd) || priceTnd <= 0 || priceTnd > 1000000)) {
    return null;
  }
  if (isPublished && priceTnd === null) return null;

  const rawVariants = Array.isArray(raw.variants) ? raw.variants : [];
  if (rawVariants.length > AVAILABLE_SIZES.length * 12) return null;

  const variants: ProductVariantInput[] = [];
  const keys = new Set<string>();
  for (const item of rawVariants) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const variant = item as Record<string, unknown>;
    const size = typeof variant.size === "string" ? variant.size.trim() : "";
    const color = typeof variant.color === "string" ? variant.color.trim() : "";
    const stock = Number(variant.stock);
    const variantPrice = variant.priceTnd;
    const normalizedPrice =
      variantPrice === null || variantPrice === "" || variantPrice === undefined
        ? null
        : Number(variantPrice);

    if (
      !AVAILABLE_SIZES.includes(size as (typeof AVAILABLE_SIZES)[number]) ||
      !color ||
      color.length > 48 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      stock > 100000 ||
      (normalizedPrice !== null &&
        (!Number.isFinite(normalizedPrice) || normalizedPrice <= 0 || normalizedPrice > 1000000))
    ) {
      return null;
    }

    const key = `${size.toLowerCase()}|${color.toLowerCase()}`;
    if (keys.has(key)) return null;
    keys.add(key);
    variants.push({
      ...(typeof variant.id === "string" ? { id: variant.id } : {}),
      size,
      color,
      stock,
      priceTnd: normalizedPrice,
    });
  }

  if (isPublished && variants.length === 0) return null;
  const id = typeof raw.id === "string" ? raw.id : undefined;
  const collectionId =
    typeof raw.collectionId === "string" && raw.collectionId.length > 0
      ? raw.collectionId
      : null;

  return {
    ...(id ? { id } : {}),
    name,
    description,
    descriptionEn,
    priceTnd,
    collectionId,
    isCustomizable: raw.isCustomizable === true,
    isPublished,
    variants,
  };
}

export function createSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 100) || "hoodie";
}
