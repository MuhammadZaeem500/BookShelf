"use client";
import { useEffect, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
import BookCover from "@/components/ui/BookCover";
import { BookGridItem } from "@/types";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";

export default function FavoriteShareCardModal({ book, onClose }: { book: BookGridItem; onClose: () => void }) {
  const item = book as BookGridItem & {
    book?: { title?: string; author?: string; coverUrl?: string | null; coverImage?: string | null };
    volumeInfo?: { title?: string; authors?: string[] };
  };
  const title = item.title ?? item.book?.title ?? item.volumeInfo?.title ?? "Untitled Book";
  const author = item.author ?? item.book?.author ?? item.volumeInfo?.authors?.[0] ?? "";
  const cover = item.coverUrl || item.coverImage || item.book?.coverUrl || item.book?.coverImage;
  const toast = useToast();
  const [note, setNote] = useState(""); const [shareUrl, setShareUrl] = useState(""); const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  useEffect(() => { const close = (e: KeyboardEvent) => e.key === "Escape" && onClose(); document.addEventListener("keydown", close); fetchApi<Array<{ note?: string; shareSlug?: string }>>(`/users/me/favorites/share-card?bookId=${book.id}`).then((cards) => { const card = cards?.[0]; if (card) { setNote(card.note || ""); if (card.shareSlug) setShareUrl(`${window.location.origin}/share/${card.shareSlug}`); } }).catch(() => undefined); return () => document.removeEventListener("keydown", close); }, [book.id, onClose]);
  const save = async () => { setSaving(true); setError(null); try { const result = await fetchApi<{ shareUrl: string }>("/users/me/favorites/share-card", { method: "POST", body: JSON.stringify({ bookId: book.id, note }) }); if (result?.shareUrl) setShareUrl(`${window.location.origin}${result.shareUrl}`); toast.success("Share card saved"); } catch (e) { setError(e instanceof Error ? e.message : "Couldn't save the share card."); } finally { setSaving(false); } };
  const [downloading, setDownloading] = useState(false);
  const coverUrl = cover;
  const drawFallbackCover = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = "#7b3f22"; ctx.fillRect(850, 90, 260, 390);
    ctx.fillStyle = "rgba(43,33,24,.22)"; ctx.fillRect(850, 90, 7, 390);
    ctx.fillStyle = "rgba(255,250,245,.65)"; ctx.font = "600 13px sans-serif";
    ctx.fillText("BOOKSHELF", 872, 125);
    ctx.fillStyle = "#fffaf5"; ctx.font = "700 25px Georgia";
    const words = title.split(" "); let line = ""; let y = 355;
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > 205) { ctx.fillText(line, 872, y); y -= 31; line = word; } else line = next;
    }
    if (line) ctx.fillText(line, 872, y);
    ctx.font = "15px sans-serif"; ctx.fillStyle = "rgba(255,250,245,.78)";
    if (author) ctx.fillText(author, 872, Math.min(445, y + 28), 205);
  };
  const drawWrapped = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines: number) => {
    const words = text.split(/\s+/);
    let line = "";
    let lines: string[] = [];
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    lines = lines.slice(0, maxLines);
    if (words.length && lines.length === maxLines && lines[maxLines - 1] !== line) {
      lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -1)}…`;
    }
    lines.forEach((value, index) => ctx.fillText(value, x, y + index * lineHeight));
  };
  const downloadCard = async () => {
    setDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1200; canvas.height = 760;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is unavailable.");
      const gradient = context.createLinearGradient(0, 0, 1200, 760);
      gradient.addColorStop(0, "#1c1512"); gradient.addColorStop(1, "#332019");
      context.fillStyle = gradient; context.fillRect(0, 0, 1200, 760);
      context.strokeStyle = "rgba(226, 154, 92, 0.45)";
      context.lineWidth = 3;
      context.strokeRect(18, 18, 1164, 724);
      if (coverUrl) {
        try {
          const image = new Image();
          image.crossOrigin = "anonymous";
          image.src = `/api/cover-proxy?url=${encodeURIComponent(coverUrl)}`;
          await new Promise<void>((resolve, reject) => {
            image.onload = () => resolve();
            image.onerror = () => reject(new Error("cover"));
          });
          context.save();
          context.beginPath(); context.roundRect(850, 90, 260, 390, 18); context.clip();
          const scale = Math.max(260 / image.width, 390 / image.height);
          const width = image.width * scale; const height = image.height * scale;
          context.drawImage(image, 850 + (260 - width) / 2, 90 + (390 - height) / 2, width, height);
          context.restore();
        } catch {
          drawFallbackCover(context);
        }
      } else {
        drawFallbackCover(context);
      }
      context.fillStyle = "#f2c08b"; context.font = "700 30px Georgia"; context.fillText("BOOKSHELF", 70, 80);
      context.fillStyle = "#ffffff"; context.font = "700 42px Georgia"; drawWrapped(context, title, 70, 190, 650, 48, 3);
      context.fillStyle = "#b8aea6"; context.font = "26px sans-serif"; context.fillText(`by ${author}`, 70, 350);
      context.fillStyle = "#f2c08b"; context.font = "700 24px sans-serif"; context.fillText("Favorite Book Spotlight", 70, 680);
      if (note) { context.fillStyle = "#e8ddd5"; context.font = "italic 26px sans-serif"; drawWrapped(context, `“${note.slice(0, 120)}”`, 70, 500, 700, 34, 3); }
      const link = document.createElement("a");
      link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "book"}-spotlight.png`;
      link.href = canvas.toDataURL("image/png"); link.click();
      toast.success("Card downloaded");
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn't download the card."); }
    finally { setDownloading(false); }
  };
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-scrim/40 px-4 py-6" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section role="dialog" aria-modal="true" aria-labelledby="share-title" className="w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-2xl border border-line !bg-white p-4 shadow-xl dark:!bg-surface sm:p-6"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><h2 id="share-title" className="font-serif text-xl font-bold text-ink">Favorite Book Spotlight</h2><p className="mt-1 truncate text-sm font-semibold text-ink">{title}</p>{author && <p className="truncate text-xs text-ink-soft">{author}</p>}</div><button type="button" onClick={onClose} aria-label="Close" className="btn btn-ghost h-9 w-9 shrink-0 rounded-full p-0"><X className="h-4 w-4" /></button></div><div className="mt-5 rounded-2xl border border-[#8f5b3b] bg-[#1c1512] p-4 shadow-sm"><div className="flex min-w-0 gap-4"><BookCover title={title} author={author} src={coverUrl} className="w-24 shrink-0" /><div className="flex min-w-0 flex-1 flex-col justify-between"><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-widest text-[#d99b78]">BOOKSHELF</p><p className="mt-3 line-clamp-3 break-words font-serif text-lg font-bold leading-tight text-white">{title}</p>{author && <p className="mt-2 line-clamp-2 break-words text-sm text-[#b8aea6]">by {author}</p>}</div><p className="mt-4 text-xs font-semibold text-[#f2c08b]">Favorite Book Spotlight</p></div></div>{note && <p className="mt-4 border-t border-[#8f5b3b] pt-3 text-sm italic text-stone-200">“{note}”</p>}</div><label className="mt-5 block text-sm font-semibold text-ink">Personal highlight<textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} placeholder="Why do you recommend it?" className="mt-2 w-full rounded-xl border border-line bg-transparent p-3 text-base text-ink outline-none focus:border-accent" /></label>{error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}<div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={saving} onClick={save} className="btn btn-primary btn-sm">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Share Card"}</button><button type="button" disabled={downloading} onClick={downloadCard} className="btn btn-secondary btn-sm"><Download className="h-3.5 w-3.5" />{downloading ? "Preparing…" : "Download Card"}</button>{shareUrl && <button type="button" onClick={() => navigator.clipboard.writeText(shareUrl).then(() => toast.success("Link copied"))} className="btn btn-secondary btn-sm">Copy Link</button>}</div></section></div>;
}
