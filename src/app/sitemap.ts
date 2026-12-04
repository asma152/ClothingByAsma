import type { MetadataRoute } from "next";
import { getPublishedProducts } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl) return [];
  const origin = siteUrl.replace(/\/$/, "");
  const products = await getPublishedProducts();
  return [
    { url: origin + "/", changeFrequency: "weekly", priority: 1 },
    { url: origin + "/boutique", changeFrequency: "daily", priority: 0.9 },
    { url: origin + "/personnaliser", changeFrequency: "monthly", priority: 0.7 },
    { url: origin + "/contact", changeFrequency: "monthly", priority: 0.5 },
    { url: origin + "/livraison-retours", changeFrequency: "monthly", priority: 0.5 },
    ...products.map((product) => ({
      url: origin + "/boutique/" + product.slug,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: product.images.map((image) => image.image_url).filter((url): url is string => Boolean(url)),
    })),
  ];
}