"use client";

import { RotateCcw } from "lucide-react";
import { RecentSearchesCardProps } from "@/src/types";

export default function RecentSearchesCard({
  searches,
  onSelectSearch,
  onClearAll,
}: RecentSearchesCardProps) {
  return (
    <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-serif font-bold text-xl text-ink">
          Recent Searches
        </h3>
        {onClearAll && (
          <button
            onClick={onClearAll}
            className="text-xs text-muted hover:text-accent transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="space-y-3">
        {searches.map((term, index) => (
          <button
            key={index}
            onClick={() => onSelectSearch?.(term)}
            className="w-full flex items-center gap-3 text-left text-sm text-ink-soft hover:text-accent transition-colors group"
          >
            <RotateCcw className="w-4 h-4 text-muted group-hover:text-accent shrink-0" />
            <span className="truncate">{term}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
