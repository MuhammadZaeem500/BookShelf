"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, RotateCcw, Search, X } from "lucide-react";
import { settingsService } from "@/lib/services/settingsService";

const genres = ["Literary Fiction", "Sci-Fi", "Mystery", "Philosophy", "Biography", "Romance", "Fantasy", "History", "Horror", "Memoir", "Poetry", "Thriller", "Self-Help", "Young Adult"];

export default function RecommendationTuningModal({ isOpen, onClose, onSaved }: { isOpen: boolean; onClose: () => void; onSaved: () => void }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setError(null);
    settingsService.getRecommendationPreferences()
      .then((value) => setSelected(value.preferredGenres || []))
      .catch(() => setError("We couldn't load your current preferences."))
      .finally(() => setLoading(false));
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && !saving && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [isOpen, onClose, saving]);

  const filteredGenres = useMemo(() => genres.filter((genre) => genre.toLowerCase().includes(query.toLowerCase())), [query]);
  if (!isOpen) return null;

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await settingsService.updateRecommendationPreferences({ preferredGenres: selected });
      onSaved();
      onClose();
    } catch {
      setError("Couldn't save preferences. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-scrim/40 px-4 py-6" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="tune-title" aria-describedby="tune-description" className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-line !bg-white text-ink shadow-xl dark:!bg-surface">
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-line p-4 sm:p-6">
          <div className="min-w-0">
            <h2 id="tune-title" className="font-serif text-xl font-bold">Tune Recommendations</h2>
            <p id="tune-description" className="mt-1 text-sm text-ink-soft">Select genres or focus areas to improve your future book picks.</p>
            <p className="mt-2 text-xs font-semibold text-accent" aria-live="polite">{selected.length} {selected.length === 1 ? "genre" : "genres"} selected</p>
          </div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Close modal" className="btn btn-ghost h-9 w-9 shrink-0 rounded-full p-0 focus-visible:ring-2 focus-visible:ring-accent"><X className="h-4 w-4" /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {error && <p role="alert" className="mb-4 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
          {loading ? <div className="flex items-center justify-center gap-2 py-10 text-sm text-ink-soft"><Loader2 className="h-4 w-4 animate-spin" />Loading preferences…</div> : <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">Preferred genres</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setSelected([])} disabled={!selected.length} className="text-xs font-semibold text-accent hover:underline disabled:opacity-40">Clear all</button>
                <button type="button" onClick={() => setSelected(["Literary Fiction", "Mystery", "Fantasy"])} className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"><RotateCcw className="h-3 w-3" />Reset defaults</button>
              </div>
            </div>
            <label className="relative mt-3 block"><span className="sr-only">Filter genres</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a genre" className="w-full rounded-xl border border-line bg-transparent py-2.5 pl-9 pr-3 text-base text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 sm:text-sm" /></label>
            <div className="mt-4 flex flex-wrap gap-2">{filteredGenres.map((genre) => { const active = selected.includes(genre); return <button key={genre} type="button" aria-pressed={active} onClick={() => setSelected((current) => active ? current.filter((item) => item !== genre) : [...current, genre])} className={`inline-flex min-h-10 items-center gap-1 rounded-full border px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${active ? "border-accent bg-accent text-on-accent" : "border-line bg-transparent text-ink-soft hover:border-accent hover:text-ink"}`}>{active && <Check className="h-3.5 w-3.5" />}{genre}</button>; })}</div>
            {!selected.length && <p className="mt-4 text-xs text-ink-soft">No genres selected — we&apos;ll fall back to your general reading activity.</p>}
          </>}
        </div>
        <footer className="sticky bottom-0 flex shrink-0 justify-end gap-2 border-t border-line !bg-white p-4 dark:!bg-surface sm:p-6">
          <button type="button" onClick={onClose} disabled={saving} className="btn btn-secondary btn-sm">Cancel</button>
          <button type="button" onClick={save} disabled={saving || loading} className="btn btn-primary btn-sm min-w-32">{saving ? <><Loader2 className="h-4 w-4 animate-spin" />Saving…</> : "Save Preferences"}</button>
        </footer>
      </section>
    </div>
  );
}
