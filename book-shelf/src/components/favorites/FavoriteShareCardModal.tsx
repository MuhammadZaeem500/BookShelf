"use client";
import { useEffect, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
import BookCover from "@/components/ui/BookCover";
import { BookGridItem } from "@/types";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";

export default function FavoriteShareCardModal({ book, onClose }: { book: BookGridItem; onClose: () => void }) {
  const toast = useToast();
  const [note, setNote] = useState(""); const [shareUrl, setShareUrl] = useState(""); const [saving, setSaving] = useState(false); const [error, setError] = useState<string | null>(null);
  useEffect(() => { const close = (e: KeyboardEvent) => e.key === "Escape" && onClose(); document.addEventListener("keydown", close); fetchApi<Array<{ note?: string; shareSlug?: string }>>(`/users/me/favorites/share-card?bookId=${book.id}`).then((cards) => { const card = cards?.[0]; if (card) { setNote(card.note || ""); if (card.shareSlug) setShareUrl(`${window.location.origin}/share/${card.shareSlug}`); } }).catch(() => undefined); return () => document.removeEventListener("keydown", close); }, [book.id, onClose]);
  const save = async () => { setSaving(true); setError(null); try { const result = await fetchApi<{ shareUrl: string }>("/users/me/favorites/share-card", { method: "POST", body: JSON.stringify({ bookId: book.id, note }) }); if (result?.shareUrl) setShareUrl(`${window.location.origin}${result.shareUrl}`); toast.success("Share card saved"); } catch (e) { setError(e instanceof Error ? e.message : "Couldn't save the share card."); } finally { setSaving(false); } };
  const [downloading, setDownloading] = useState(false);
  const coverUrl = book.coverUrl || (book as BookGridItem & { coverImage?: string }).coverImage;
  const drawFallbackCover = (ctx: CanvasRenderingContext2D) => {
    ctx.fillStyle = "#7b3f22"; ctx.fillRect(850, 90, 260, 390);
    ctx.fillStyle = "rgba(43,33,24,.22)"; ctx.fillRect(850, 90, 7, 390);
    ctx.fillStyle = "rgba(255,250,245,.65)"; ctx.font = "600 13px sans-serif";
    ctx.fillText("BOOKSHELF", 872, 125);
    ctx.fillStyle = "#fffaf5"; ctx.font = "700 25px Georgia";
    const words = book.title.split(" "); let line = ""; let y = 355;
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > 205) { ctx.fillText(line, 872, y); y -= 31; line = word; } else line = next;
    }
    if (line) ctx.fillText(line, 872, y);
    ctx.font = "15px sans-serif"; ctx.fillStyle = "rgba(255,250,245,.78)";
    ctx.fillText(book.author, 872, Math.min(445, y + 28), 205);
  };
  const downloadCard = async () => {
    setDownloading(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1200; canvas.height = 760;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas is unavailable.");
      const gradient = context.createLinearGradient(0, 0, 1200, 760);
      gradient.addColorStop(0, "#fffaf5"); gradient.addColorStop(1, "#ead7c5");
      context.fillStyle = gradient; context.fillRect(0, 0, 1200, 760);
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
      context.fillStyle = "#7b3f22"; context.font = "700 30px Georgia"; context.fillText("BOOKSHELF", 70, 80);
      context.fillStyle = "#2b211b"; context.font = "700 58px Georgia";
      const title = book.title.length > 28 ? `${book.title.slice(0, 28)}…` : book.title;
      context.fillText(title, 70, 300);
      context.font = "32px sans-serif"; context.fillStyle = "#66584f"; context.fillText(`by ${book.author}`, 70, 355);
      if (book.genre) context.fillText(book.genre, 70, 415);
      if (note) { context.font = "italic 26px sans-serif"; context.fillText(`“${note.slice(0, 70)}”`, 70, 500); }
      context.font = "22px sans-serif"; context.fillStyle = "#7b3f22"; context.fillText("Favorite Book Spotlight", 70, 680);
      const link = document.createElement("a");
      link.download = `${book.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "book"}-spotlight.png`;
      link.href = canvas.toDataURL("image/png"); link.click();
      toast.success("Card downloaded");
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn't download the card."); }
    finally { setDownloading(false); }
  };
  return <div className="fixed inset-0 z-[100] flex items-center justify-center bg-scrim/40 px-4 py-6" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section role="dialog" aria-modal="true" aria-labelledby="share-title" className="w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-2xl border border-line !bg-white p-4 shadow-xl dark:!bg-surface sm:p-6"><div className="flex items-start justify-between gap-4"><h2 id="share-title" className="font-serif text-xl font-bold text-ink">Favorite Book Spotlight</h2><button type="button" onClick={onClose} aria-label="Close" className="btn btn-ghost h-9 w-9 shrink-0 rounded-full p-0"><X className="h-4 w-4" /></button></div><div className="mt-5 rounded-2xl border border-line bg-[#fffaf5] p-4 shadow-sm"><div className="flex gap-4"><BookCover title={book.title} author={book.author} src={coverUrl} className="w-24 shrink-0" /><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-widest text-accent">BOOKSHELF</p><p className="mt-2 font-serif text-lg font-bold text-ink">{book.title}</p><p className="text-sm text-ink-soft">{book.author}</p>{book.genre && <span className="pill pill-neutral mt-2">{book.genre}</span>}</div></div>{note && <p className="mt-4 border-t border-line pt-3 text-sm italic text-ink-soft">“{note}”</p>}</div><label className="mt-5 block text-sm font-semibold text-ink">Personal highlight<textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={3} placeholder="Why do you recommend it?" className="mt-2 w-full rounded-xl border border-line bg-transparent p-3 text-base text-ink outline-none focus:border-accent" /></label>{error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}<div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={saving} onClick={save} className="btn btn-primary btn-sm">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Share Card"}</button><button type="button" disabled={downloading} onClick={downloadCard} className="btn btn-secondary btn-sm"><Download className="h-3.5 w-3.5" />{downloading ? "Preparing…" : "Download Card"}</button>{shareUrl && <button type="button" onClick={() => navigator.clipboard.writeText(shareUrl).then(() => toast.success("Link copied"))} className="btn btn-secondary btn-sm">Copy Link</button>}</div></section></div>;
}
