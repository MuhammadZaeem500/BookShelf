"use client";

import { TrendingSearchesCardProps } from "@/src/types";

interface ExtendedTrendingProps extends TrendingSearchesCardProps {
  onClearTrending?: () => void;
}

export default function TrendingSearchesCard({
  trendingItems,
  onSelectTrending,
  onClearTrending,
}: ExtendedTrendingProps) {
  return (
    <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-serif font-bold text-xl text-ink">
          Trending Searches
        </h3>
        {onClearTrending && trendingItems.length > 0 && (
          <button
            onClick={onClearTrending}
            className="text-xs font-medium text-muted hover:text-accent transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      <div className="space-y-3">
        {trendingItems.map((item, index) => {
          const rank = index + 1;
          const isTopThree = rank <= 3;

          return (
            <button
              key={index}
              onClick={() => onSelectTrending?.(item)}
              className="w-full flex items-center gap-4 text-left group cursor-pointer p-1 rounded-xl hover:bg-subtle/40 transition-colors"
            >
              <span
                className={`font-bold text-base w-4 text-center shrink-0 ${
                  isTopThree ? "text-accent" : "text-muted"
                }`}
              >
                {rank}
              </span>
              <span className="text-sm text-ink-soft group-hover:text-accent transition-colors truncate">
                {item}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
