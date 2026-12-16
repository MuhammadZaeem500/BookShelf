"use client";

import React, { useState, useEffect } from "react";
import { coverSrc } from "@/lib/covers";
import { Star } from "lucide-react";
import { fetchApi } from "@/lib/api";
import {
  formatReadDate,
  formatTimeAgo,
  isFollowActivity,
} from "@/lib/activity";
import {
  FOLLOWING_UPDATED_EVENT,
  LIBRARY_UPDATED_EVENT,
} from "@/lib/events";
import FollowActivityRow from "@/components/activity/FollowActivityRow";
import { ActivityItem, ActivityApiResponse } from "@/types";

function ActivityCover({
  coverImage,
  title,
  className,
}: {
  coverImage?: string | null;
  title: string;
  className: string;
}) {
  return (
    <div
      className={`${className} rounded-md overflow-hidden shrink-0 bg-subtle shadow-xs border border-black/10`}
    >
      {coverImage && (
        <img
          src={coverSrc(coverImage) ?? undefined}
          alt={title}
          decoding="async"
          loading="lazy"
          className="w-full h-full object-cover"
        />
      )}
    </div>
  );
}

export default function ActivityPage() {
  const [activeTab, setActiveTab] = useState<"my" | "friends">("my");
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);

  useEffect(() => {
    // Ignore a response that arrives after the reader switched tabs
    let cancelled = false;

    async function loadFeed(showSpinner: boolean) {
      try {
        if (showSpinner) setLoading(true);
        const scope = activeTab === "my" ? "me" : "friends";
        const res = await fetchApi<ActivityApiResponse>(
          `/activities?limit=30&page=1&scope=${scope}`,
        );
        if (cancelled) return;
        setActivities(res?.data || []);
        setLoadFailed(false);
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch activity feed:", err);
        setActivities([]);
        setLoadFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    // Books started / logged or people followed from the search bar show up
    // here without a page refresh.
    const refresh = () => loadFeed(false);
    window.addEventListener(LIBRARY_UPDATED_EVENT, refresh);
    window.addEventListener(FOLLOWING_UPDATED_EVENT, refresh);
    void loadFeed(true);

    return () => {
      cancelled = true;
      window.removeEventListener(LIBRARY_UPDATED_EVENT, refresh);
      window.removeEventListener(FOLLOWING_UPDATED_EVENT, refresh);
    };
  }, [activeTab]);

  // The backend already scopes the feed per tab (me | friends). Follow entries
  // belong to "My Activity" only: friends' follows are never shown.
  const filteredActivities =
    activeTab === "friends"
      ? activities.filter((a) => !isFollowActivity(a.type))
      : activities;

  const formatActionText = (
    type: string,
    isMy: boolean,
    metadata?: ActivityItem["metadata"]
  ) => {
    if (
      (type === "LOGGED_BOOK" || type === "LOGGED_BOOK_PAST") &&
      metadata?.actionText
    ) {
      return isMy
        ? `YOU ${metadata.actionText.toUpperCase()}`
        : metadata.actionText;
    }
    switch (type) {
      case "REVIEW_ADDED":
      case "WRITTEN_REVIEW":
        return isMy ? "YOU REVIEWED" : "reviewed";
      case "LOGGED_BOOK":
        return isMy ? "YOU UPDATED READING STATUS" : "updated reading status";
      default:
        return isMy ? "UPDATED ACTIVITY" : "updated activity";
    }
  };

  const getInitials = (name?: string, email?: string) => {
    if (name) {
      return name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    return email ? email[0].toUpperCase() : "U";
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-transparent p-4 sm:p-6 space-y-6 text-ink dark:text-ink">
      <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
        Activity
      </h1>

      {/* Tab Controls */}
      <div className="liquid-glass bg-transparent p-1 border border-line dark:border-line rounded-2xl flex items-center">
        <button
          onClick={() => setActiveTab("my")}
          className={`flex-1 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all ${
            activeTab === "my"
              ? "liquid-glass bg-transparent text-ink dark:text-ink shadow-xs"
              : "text-ink-soft dark:text-muted hover:text-ink dark:hover:text-ink"
          }`}
        >
          My Activity
        </button>
        <button
          onClick={() => setActiveTab("friends")}
          className={`flex-1 py-2.5 text-xs sm:text-sm font-semibold rounded-xl transition-all ${
            activeTab === "friends"
              ? "liquid-glass bg-transparent text-ink dark:text-ink shadow-xs"
              : "text-ink-soft dark:text-muted hover:text-ink dark:hover:text-ink"
          }`}
        >
          Friends&apos; Activity
        </button>
      </div>

      {/* Activity List Container */}
      <div className="liquid-glass bg-transparent border border-line dark:border-line rounded-3xl overflow-hidden divide-y divide-line dark:divide-line shadow-sm min-h-50">
        {loading ? (
          <div className="p-12 text-center text-sm text-muted">
            Loading activities...
          </div>
        ) : loadFailed ? (
          <div className="p-12 text-center text-sm text-danger">
            Couldn&apos;t load your activity. Please try again.
          </div>
        ) : filteredActivities.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted">
            {activeTab === "my"
              ? "Nothing here yet. Start a book or follow a reader and it will show up."
              : "No recent activity from the people you follow."}
          </div>
        ) : (
          filteredActivities.map((item) => {
            // Who I followed / who followed me (My Activity only)
            if (isFollowActivity(item.type)) {
              return <FollowActivityRow key={item.id} item={item} />;
            }

            const title = item.metadata?.title || "Untitled Book";
            const author = item.metadata?.author || "Unknown Author";
            const rating = item.metadata?.rating;
            const review =
              item.metadata?.review || item.metadata?.content || "";
            const coverImage = item.metadata?.coverImage;
            const readOn = formatReadDate(item.metadata?.readOn);

            return activeTab === "my" ? (
              /* MY ACTIVITY ITEM */
              <div
                key={item.id}
                className="p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-subtle/40 transition-colors"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <ActivityCover
                    coverImage={coverImage}
                    title={title}
                    className="w-16 sm:w-20 h-24 sm:h-28"
                  />

                  <div className="space-y-1 min-w-0 pt-0.5">
                    <span className="text-[13px] font-bold tracking-widest text-muted uppercase">
                      {formatActionText(item.type, true, item.metadata)}
                    </span>
                    <h3 className="font-serif font-bold text-base sm:text-lg text-ink leading-tight truncate">
                      {title}
                    </h3>
                    {author && (
                      <p className="text-xs text-ink-soft">{author}</p>
                    )}

                    {rating && (
                      <div className="flex items-center gap-0.5 pt-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${
                              i < rating
                                ? "text-accent fill-accent-secondary"
                                : "text-line fill-subtle"
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    {review && (
                      <p className="text-xs italic text-ink-soft pt-1 max-w-xl leading-relaxed">
                        &ldquo;{review}&rdquo;
                      </p>
                    )}

                    <p className="text-[13px] text-muted pt-1">
                      {readOn
                        ? `Read on ${readOn} · added ${formatTimeAgo(item.createdAt)}`
                        : formatTimeAgo(item.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* FRIENDS' ACTIVITY ITEM */
              <div
                key={item.id}
                className="p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-subtle/40 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-accent text-on-accent font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    {getInitials(item.user?.name, item.user?.email)}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <p className="text-sm text-ink">
                      <span className="font-bold">
                        {item.user?.name || item.user?.email || "User"}
                      </span>{" "}
                      <span className="text-ink-soft">
                        {formatActionText(item.type, false, item.metadata)}
                      </span>{" "}
                      {item.type !== "BECAME_FRIENDS" && (
                        <span className="font-serif italic font-semibold text-ink">
                          {title}
                        </span>
                      )}
                    </p>
                    {item.type !== "BECAME_FRIENDS" && author && (
                      <p className="text-xs text-ink-soft">{author}</p>
                    )}

                    {rating && (
                      <div className="flex items-center gap-0.5 pt-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${
                              i < rating
                                ? "text-accent fill-accent-secondary"
                                : "text-line fill-subtle"
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    {review && (
                      <p className="text-xs italic text-ink-soft pt-1 max-w-xl leading-relaxed">
                        &ldquo;{review}&rdquo;
                      </p>
                    )}

                    <p className="text-[13px] text-muted pt-1">
                      {formatTimeAgo(item.createdAt)}
                    </p>
                  </div>
                </div>

                {item.type !== "BECAME_FRIENDS" && (
                  <ActivityCover
                    coverImage={coverImage}
                    title={title}
                    className="w-14 sm:w-16 h-20 sm:h-24"
                  />
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
