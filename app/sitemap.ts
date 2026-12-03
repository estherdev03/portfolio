import type { MetadataRoute } from "next";
import { projects, site } from "@/content/content";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.url, changeFrequency: "monthly", priority: 1 },
    ...Object.keys(projects).map((slug) => ({
      url: `${site.url}/work/${slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
