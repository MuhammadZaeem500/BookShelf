"use client";

import { Check, X } from "lucide-react";
import { EditGenresModalProps } from "@/types";

export default function EditGenresModal({
  isOpen,
  allGenres,
  tempGenres,
  onToggleGenre,
  onClose,
  onSave,
}: EditGenresModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-scrim/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="liquid-glass w-full max-w-[calc(100vw-2rem)] sm:max-w-md max-h-[85dvh] overflow-y-auto bg-surface border border-line rounded-2xl p-4 sm:p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-xl   text-ink">
            Edit Preferred Genres
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-soft hover:text-ink"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-ink-soft">
          Select the genres you enjoy reading to personalize your homepage recommendations.
        </p>

        <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto py-2">
          {allGenres.map((genre) => {
            const isSelected = tempGenres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => onToggleGenre(genre)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  isSelected
                    ? "bg-accent text-on-accent shadow-xs"
                    : "bg-subtle text-ink-soft hover:bg-subtle"
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5 stroke-3" />}
                {genre}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-line">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-ink-soft hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-4 py-2 bg-accent hover:bg-accent-hover text-on-accent font-semibold text-xs rounded-xl transition-colors"
          >
            Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
