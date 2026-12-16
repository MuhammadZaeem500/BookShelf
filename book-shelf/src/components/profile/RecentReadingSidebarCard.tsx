"use client";

import React, { useState, useEffect } from "react";
import { coverSrc } from "@/lib/covers";
import { Star } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { RecentReadingItem } from "@/types";


export default function RecentReadingSidebarCard() {
  const [items, setItems] = useState<RecentReadingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRecentReading() {
      try {
        setLoading(true);
        const data = await fetchApi<RecentReadingItem[]>("/books/recent?limit=5");
        setItems(data || []);
      } catch (err) {
        console.error("Failed to fetch recent reading books:", err);
        setItems([]);
      } finally {
        setLoading(false);
      }
    }

    void fetchRecentReading();
  }, []);

  if (loading) {
    return (
      <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 space-y-4 animate-pulse">
        <div className="h-5 bg-subtle rounded w-1/2" />
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-10 h-14 bg-subtle rounded-md shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 bg-subtle rounded w-3/4" />
                <div className="h-3 bg-subtle rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 text-center space-y-2">
        <h3 className="font-serif font-bold text-xl text-ink">Recent Reading</h3>
        <p className="text-xs text-ink-soft">No finished books yet. Start reading to see history here!</p>
      </div>
    );
  }

  return (
    <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 space-y-4">
      <h3 className="font-serif font-bold text-xl text-ink">Recent Reading</h3>

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-14 h-20 rounded-md bg-subtle shrink-0 border border-black/10 overflow-hidden">
                {item.coverUrl && (
                  <img
                    src={coverSrc(item.coverUrl) ?? undefined}
                    loading="lazy"
                    decoding="async"
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-serif font-bold text-sm text-ink truncate">{item.title}</p>
                <p className="text-xs text-ink-soft truncate">{item.author}</p>
                <div className="flex text-accent pt-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className={`w-3 h-3 ${i < item.rating ? "fill-accent-secondary" : "text-line"}`} />
                  ))}
                </div>
              </div>
            </div>
            <span className="text-[13px] text-muted shrink-0">{item.dateLabel}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
