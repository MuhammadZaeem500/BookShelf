// Shared cover URL handling, so every page loads covers the same way.
//  - Plain http is upgraded to https.
//  - Open Library covers use the size the screen needs: "M" for thumbnails
//    (about half the bytes of "L"), "L" only for the large hero cover.
//  - Open Library and archive.org covers go through /api/cover-proxy, so the
//    CDN keeps them after the first request (archive.org redirects are followed
//    once on the server, not on every page view).

export type CoverSize = "M" | "L";

export function coverSrc(
  url: string | null | undefined,
  size: CoverSize = "M",
): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;

  let target: URL;
  try {
    target = new URL(trimmed.replace(/^http:\/\//i, "https://"));
  } catch {
    return null;
  }

  if (target.hostname === "covers.openlibrary.org") {
    target.pathname = target.pathname.replace(/-[SML]\.jpg$/i, `-${size}.jpg`);
  } else if (!target.hostname.endsWith(".archive.org")) {
    return target.toString();
  }
  return `/api/cover-proxy?url=${encodeURIComponent(target.toString())}`;
}
