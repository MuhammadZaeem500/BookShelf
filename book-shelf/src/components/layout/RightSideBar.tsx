"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import HomePageRightSidebar from "@/components/home/HomePageSideBar";
import SearchRightSidebar from "@/components/search/SearchRightSidebar";
import LibraryRightSidebar from "@/components/library/LibraryRightSidebar";
import WantToReadRightSidebar from "@/components/library/WantToReadRightSidebar";
import RecommendedRightSidebar from "@/components/recommended/RecommendedRightSidebar";
import FavoritesRightSidebar from "@/components/favorites/FavoritesRightSidebar";
import ActivityRightSidebar from "@/components/activity/ActivityRightSidebar";
import ProfileRightSidebar from "@/components/profile/ProfileRightSidebar";
import { fetchApi } from "@/lib/api";
import type { Book, BookGridItem, RecommendedBook, WantToReadBook } from "@/types";

export default function RightSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [featured, setFeatured] = useState<
    WantToReadBook | RecommendedBook | BookGridItem | null
  >(null);

  useEffect(() => {
    if (
      !["/want-to-read", "/recommended-for-you", "/favorites"].includes(pathname)
    ) {
      return;
    }

    let ignore = false;

    async function fetchFeatured() {
      try {
        if (pathname === "/want-to-read") {
          const data = await fetchApi<{ books?: WantToReadBook[] }>(
            "/books/want-to-read?limit=1",
          );
          if (!ignore) setFeatured(data?.books?.[0] || null);
        } else if (pathname === "/recommended-for-you") {
          const data = await fetchApi<RecommendedBook[]>(
            "/books/recommended?limit=1",
          );
          if (!ignore) setFeatured(data?.[0] || null);
        } else {
          const data = await fetchApi<
            Array<{ book: Book; status?: string; isFavorite?: boolean }>
          >("/books/user-books?favorite=true");
          const row = data?.[0];
          if (!ignore) {
            setFeatured(
              row
                ? ({
                    ...row.book,
                    coverUrl: row.book.coverUrl ?? row.book.coverImage ?? null,
                    status: row.status as Book["status"],
                    isFavorite: row.isFavorite,
                  } as BookGridItem)
                : null,
            );
          }
        }
      } catch {
        if (!ignore) setFeatured(null);
      }
    }

    void fetchFeatured();

    return () => {
      ignore = true;
    };
  }, [pathname]);

  if (pathname === "/profile/edit") {
    return null;
  }

  const dispatchAction = (eventName: string) => {
    window.dispatchEvent(new Event(eventName));
  };

  return (
    <aside
      className={`relative h-full min-h-full shrink-0 bg-transparent text-ink transition-[width] duration-200 ${
        collapsed ? "w-24 md:w-24 lg:w-32" : "w-64 md:w-64 lg:w-72 xl:w-80"
      }`}
    >
      <div className="sticky top-16 z-20 hidden justify-center bg-transparent p-2 md:flex">
        {collapsed ? (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            aria-expanded="false"
            aria-label="Expand panel"
            title="Expand panel"
            className="btn btn-ghost btn-sm flex min-w-0 max-w-full items-center gap-2 overflow-hidden rounded-full bg-transparent! px-3 hover:bg-black/4! dark:hover:bg-white/6!"
          >
            <PanelRightOpen className="h-4 w-4 shrink-0" />
            <span className="min-w-0 truncate whitespace-nowrap">Expand</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-expanded="true"
            aria-label="Collapse panel"
            title="Collapse panel"
            className="btn btn-ghost btn-sm flex min-w-0 max-w-full items-center gap-2 overflow-hidden rounded-full bg-transparent! px-3 hover:bg-black/4! dark:hover:bg-white/6!"
          >
            <PanelRightClose className="h-4 w-4 shrink-0" />
            <span className="min-w-0 truncate whitespace-nowrap">
              Collapse panel
            </span>
          </button>
        )}
      </div>

      {!collapsed && (
        <>
          {pathname === "/home" && <HomePageRightSidebar />}
          {pathname.startsWith("/search") && <SearchRightSidebar />}
          {pathname.startsWith("/library") && <LibraryRightSidebar />}
          {pathname.startsWith("/want-to-read") && (
            <WantToReadRightSidebar
              featuredBook={featured as WantToReadBook | null}
              onOpenPriority={() =>
                dispatchAction("bookshelf:open-reading-priority")
              }
              onOpenAddBook={() => dispatchAction("bookshelf:open-add-want-to-read")}
            />
          )}
          {pathname.startsWith("/recommended-for-you") && (
            <RecommendedRightSidebar
              featuredBook={featured as RecommendedBook | null}
              onOpenBreakdown={() =>
                dispatchAction("bookshelf:open-recommendation-breakdown")
              }
              onOpenTuning={() =>
                dispatchAction("bookshelf:open-recommendation-tuning")
              }
            />
          )}
          {pathname.startsWith("/favorites") && (
            <FavoritesRightSidebar
              featuredBook={featured as BookGridItem | null}
              onOpenShareCard={() =>
                dispatchAction("bookshelf:open-favorite-share-card")
              }
            />
          )}
          {pathname.startsWith("/activity") && <ActivityRightSidebar />}
          {pathname.startsWith("/profile") && <ProfileRightSidebar />}
        </>
      )}
    </aside>
  );
}
