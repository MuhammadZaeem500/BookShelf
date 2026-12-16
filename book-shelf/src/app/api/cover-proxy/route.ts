import { NextRequest } from "next/server";

const allowedHosts = new Set([
  "books.google.com",
  "images.google.com",
  "books.googleusercontent.com",
  "covers.openlibrary.org",
  "images-na.ssl-images-amazon.com",
  "m.media-amazon.com",
  "images.randomhouse.com",
  "images.penguinrandomhouse.com",
]);

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl) return new Response("Missing url", { status: 400 });
  let target: URL;
  try { target = new URL(rawUrl); } catch { return new Response("Invalid url", { status: 400 }); }
  const allowedHost = allowedHosts.has(target.hostname) || target.hostname.endsWith(".archive.org");
  if (!(["http:", "https:"].includes(target.protocol) && allowedHost)) {
    return new Response("Unsupported image host", { status: 400 });
  }
  // Follow redirects here so the browser gets the image in one response
  const upstream = await fetch(target, { cache: "force-cache", redirect: "follow" });
  if (!upstream.ok) return new Response("Cover unavailable", { status: upstream.status });
  const contentType = upstream.headers.get("content-type") || "image/jpeg";
  if (!contentType.startsWith("image/")) return new Response("Not an image", { status: 415 });
  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800",
    "Access-Control-Allow-Origin": "*",
  };
  const length = upstream.headers.get("content-length");
  if (length) headers["Content-Length"] = length;
  return new Response(upstream.body, { headers });
}
