// Shared cover URL handling, so every page loads covers the same way.
//  - Plain http is upgraded to https.
//  - Open Library covers use the size the screen needs: "M" for thumbnails
//    (about half the bytes of "L"), "L" only for the large hero cover.
//  - archive.org covers go through /api/cover-proxy, so they get the proxy's
//    one-day browser cache and seven-day CDN cache instead of re-downloading.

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

  if (target.hostname.endsWith(".archive.org")) {
    return `/api/cover-proxy?url=${encodeURIComponent(target.toString())}`;
  }
  if (target.hostname === "covers.openlibrary.org") {
    target.pathname = target.pathname.replace(/-[SML]\.jpg$/i, `-${size}.jpg`);
  }
  return target.toString();
}
