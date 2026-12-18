import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/config";
import { listArticles, listServices } from "@/lib/db";
import { LOCALES } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const [articles, services] = await Promise.all([
    listArticles({ publishedOnly: true }),
    listServices({ activeOnly: true }),
  ]);

  const entries: MetadataRoute.Sitemap = [];
  for (const locale of LOCALES) {
    for (const route of ["", "/about", "/services", "/horary", "/astrology", "/articles", "/booking", "/contact", "/privacy"]) {
      entries.push({
        url: `${baseUrl}/${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: route === "" ? 1 : 0.8,
      });
    }
    for (const s of services) {
      entries.push({
        url: `${baseUrl}/${locale}/services/${s.slug}`,
        lastModified: new Date(s.updated_at || s.created_at),
        changeFrequency: "monthly",
        priority: 0.75,
      });
    }
    for (const a of articles) {
      entries.push({
        url: `${baseUrl}/${locale}/articles/${a.slug}`,
        lastModified: new Date(a.updated_at || a.created_at),
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }
  }
  return entries;
}
