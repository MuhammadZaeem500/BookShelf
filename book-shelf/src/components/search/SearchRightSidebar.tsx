"use client";

import { useEffect, useState } from "react";
import TrendingSearchesCard from "@/src/components/search/TrendingSearchesCard";
import PopularAuthorsCard from "@/src/components/search/PopularAuthorsCard";
import { fetchApi } from "@/src/app/lib/api";

export default function SearchRightSidebar() {
  const [trendingItems, setTrendingItems] = useState<string[]>([]);
  const [loadingTrending, setLoadingTrending] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchApi<string[]>("/books/trending", {
          suppressError: true,
        });
        if (data?.length) setTrendingItems(data);
      } catch (err) {
        console.warn("Failed to load trending", err);
      }
    };
    load();
  }, []);

  return (
    <aside className="hidden w-80 shrink-0 space-y-5 border-l border-line bg-canvas p-4 xl:sticky xl:top-24 xl:block xl:self-start">
      {/* Trending section temporarily disabled - uncomment to restore
      {trendingItems.length > 0 && (
        <div className="bg-surface dark:bg-surface border border-line dark:border-line rounded-3xl p-5">
          <h3 className="font-serif font-bold text-xl text-ink dark:text-ink mb-3">
            Trending
          </h3>
          <div className="space-y-2">
            {trendingItems.map((item, i) => (
              <div key={i} className="text-sm text-ink-soft dark:text-muted hover:text-accent cursor-pointer">
                {item}
              </div>
            ))}
          </div>
        </div>
      )}
      */}
      <PopularAuthorsCard />
    </aside>
  );
}
