import type { MetadataRoute } from "next";

const SITE_URL = "https://www.booksshelf.me";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/share/", "/auth/sign-in", "/auth/sign-up", "/auth/forgot-password"],
      disallow: [
        "/api/",
        "/activity",
        "/favorites",
        "/home",
        "/homepage",
        "/library",
        "/notifications",
        "/profile",
        "/recommended-for-you",
        "/search",
        "/settings",
        "/want-to-read",
        "/auth/reset-password",
        "/auth/verify-email",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
