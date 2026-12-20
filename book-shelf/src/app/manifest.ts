import type { MetadataRoute } from "next";

// Web app manifest, served at /manifest.webmanifest. Colours match the app's
// light canvas token (--bg-canvas), so the install splash and window match the page.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Book Shelf",
    short_name: "BookShelf",
    description: "Track, review, and discover books with Book Shelf.",
    start_url: "/home",
    scope: "/",
    id: "/home",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F7F3EC",
    theme_color: "#F7F3EC",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
