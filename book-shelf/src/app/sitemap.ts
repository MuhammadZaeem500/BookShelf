import type { MetadataRoute } from "next";

const SITE_URL = "https://www.booksshelf.me";

// Public pages only. Signed-in pages are excluded in robots.ts and set noindex.
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/auth/sign-in", "/auth/sign-up", "/auth/forgot-password"].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : 0.5,
  }));
}
