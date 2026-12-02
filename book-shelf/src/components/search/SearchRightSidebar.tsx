"use client";

import React, { useEffect, useState } from "react";
import TrendingSearchesCard from "@/src/components/search/TrendingSearchesCard";
import PopularAuthorsCard from "@/src/components/search/PopularAuthorsCard";
import { fetchApi } from "@/src/app/lib/api";

type AuthorItem = React.ComponentProps<typeof PopularAuthorsCard>["authors"][number];

const DEFAULT_AUTHORS: AuthorItem[] = [
  { name: "Colson Whitehead", initials: "CW", bg: "#2D3748", booksCount: 9 },
  { name: "Zadie Smith", initials: "ZS", bg: "#6B2D39", booksCount: 7 },
];

export default function SearchRightSidebar() {
  const [trendingItems, setTrendingItems] = useState<string[]>([]);
  const [authors] = useState<AuthorItem[]>(DEFAULT_AUTHORS);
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
    <aside className="w-80 shrink-0 p-4 space-y-5 hidden xl:block bg-[#FAF7F2] dark:bg-[#1D1A18] border-l border-[#E8E0D5] dark:border-[#2E2926]">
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
      <PopularAuthorsCard authors={authors} />
    </aside>
  );
}
