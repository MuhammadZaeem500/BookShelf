import type { MetadataRoute } from "next";
import { GENRES } from "@/lib/genres";
import { SITE_URL } from "@/lib/seo";

// Public, indexable, high-value pages only. Signed-in pages, auth flows, and
// share cards (which can be private or empty) are intentionally excluded.
export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: Array<{
    path: string;
    priority: number;
    changeFrequency: "weekly" | "monthly";
  }> = [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    {
      path: "/alternatives/goodreads",
      priority: 0.9,
      changeFrequency: "monthly",
    },
    { path: "/genres", priority: 0.8, changeFrequency: "monthly" },
  ];

  const genrePages = GENRES.map((genre) => ({
    path: `/genres/${genre.slug}`,
    priority: 0.7,
    changeFrequency: "monthly" as const,
  }));

  return [...staticPages, ...genrePages].map((page) => ({
    url: `${SITE_URL}${page.path}`,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
}
