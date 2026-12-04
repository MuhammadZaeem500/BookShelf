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
        <div className="bg-[#FFFFFF] dark:bg-[#1D1A18] border border-[#E8E0D5] dark:border-[#2E2926] rounded-3xl p-5">
          <h3 className="font-serif font-bold text-xl text-[#1A1817] dark:text-[#F5F2EB] mb-3">
            Trending
          </h3>
          <div className="space-y-2">
            {trendingItems.map((item, i) => (
              <div key={i} className="text-sm text-[#524B45] dark:text-[#A0958B] hover:text-[#C85A2B] cursor-pointer">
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
