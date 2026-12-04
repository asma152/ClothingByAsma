
export type HoodieColor = {
  name: string;
  hex: string;
};

export type HoodieVariant = {
  size: string;
  color: string;
  stock: number | null;
};

export type HoodieProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceTnd: number | null;
  colors: HoodieColor[];
  sizes: string[];
  variants: HoodieVariant[];
  images: string[];
  featured: boolean;
};

export const products: HoodieProduct[] = [
  {
    id: "hoodie-oversize-001",
    slug: "hoodie-oversize",
    name: "Hoodie Oversize",
    description:
      "Hoodie oversize mta3 CLOTHING BY ASMA. El prix, les couleurs disponibles w el stock yet2akkdou bientôt.",
    priceTnd: null,
    colors: [],
    sizes: ["XS", "S", "M", "L", "XL", "XXL"],
    variants: [],
    images: [],
    featured: true,
  },
];
