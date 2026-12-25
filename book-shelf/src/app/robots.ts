import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: [
        "/",
        "/share/",
        "/alternatives/",
        "/genres/",
        "/auth/sign-in",
        "/auth/sign-up",
        "/auth/forgot-password",
      ],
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
