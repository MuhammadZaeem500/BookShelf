export const SITE_URL = "https://www.booksshelf.me";
export const SITE_NAME = "BookShelf";
export const SITE_DESCRIPTION =
  "Track, review, and discover books with BookShelf.";
export const DEFAULT_TITLE = "BookShelf — Track and discover books";
export const DEFAULT_TITLE_TEMPLATE = "%s · BookShelf";

export const OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "BookShelf — Track, review, and discover books",
} as const;

export const TWITTER_IMAGE = OG_IMAGE.url;

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}
