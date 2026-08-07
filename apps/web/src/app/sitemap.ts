import type { MetadataRoute } from "next";
import { getHome } from "@/lib/api";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const today = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: today, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/browse`, lastModified: today, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/movies`, lastModified: today, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/genres`, lastModified: today, changeFrequency: "weekly", priority: 0.7 },
  ];

  try {
    const home = await getHome();
    const animeUrls: MetadataRoute.Sitemap = home.mostPopular.map((a) => ({
      url: `${baseUrl}/anime/${a.slug}`,
      lastModified: today,
      changeFrequency: "daily",
      priority: 0.8,
    }));
    const genreUrls: MetadataRoute.Sitemap = home.genres.map((g) => ({
      url: `${baseUrl}/browse?genre=${g.slug}`,
      lastModified: today,
      changeFrequency: "weekly",
      priority: 0.6,
    }));
    return [...staticRoutes, ...animeUrls, ...genreUrls];
  } catch {
    return staticRoutes;
  }
}
