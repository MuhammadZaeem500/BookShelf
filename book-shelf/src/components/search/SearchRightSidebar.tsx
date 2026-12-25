"use client";

import { useEffect, useState } from "react";
import TrendingSearchesCard from "@/components/search/TrendingSearchesCard";
import PopularAuthorsCard from "@/components/search/PopularAuthorsCard";
import { fetchApi } from "@/lib/api";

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
    void load();
  }, []);

  return (
    <aside className="hidden md:block min-h-full w-full min-w-0 shrink-0 space-y-5 bg-transparent p-4 xl:sticky xl:top-24 xl:self-stretch">
      <PopularAuthorsCard />
    </aside>
  );
}
