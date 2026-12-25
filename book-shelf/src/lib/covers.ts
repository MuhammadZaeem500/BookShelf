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
