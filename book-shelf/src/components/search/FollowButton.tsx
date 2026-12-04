"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, UserPlus } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { notifyFollowingUpdated } from "@/src/app/lib/events";

interface FollowButtonProps {
  userId: string;
  initialFollowing: boolean;
  // They already follow you, so the button reads "Follow back"
  followsYou?: boolean;
}

// Follow / unfollow another reader. Updates instantly and rolls back if the
// server rejects it.
export default function FollowButton({
  userId,
  initialFollowing,
  followsYou = false,
}: FollowButtonProps) {
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Adopt fresher data when a new search response disagrees with this row
  useEffect(() => {
    setFollowing(initialFollowing);
  }, [initialFollowing]);

  const toggle = async () => {
    if (busy) return;
    const next = !following;
    setBusy(true);
    setError(null);
    setFollowing(next);
    try {
      await fetchApi(`/users/${userId}/${next ? "follow" : "unfollow"}`, {
        method: "POST",
      });
      notifyFollowingUpdated();
    } catch (err: any) {
      setFollowing(!next);
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1 shrink-0">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={following}
        className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors disabled:opacity-60 cursor-pointer ${
          following
            ? "border border-line bg-surface hover:bg-subtle text-ink-soft"
            : "bg-accent hover:bg-accent-hover text-on-accent"
        }`}
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : following ? (
          <Check className="w-3.5 h-3.5" />
        ) : (
          <UserPlus className="w-3.5 h-3.5" />
        )}
        {following ? "Following" : followsYou ? "Follow back" : "Follow"}
      </button>
      {error && (
        <p className="text-[13px] text-danger max-w-36 text-right">{error}</p>
      )}
    </div>
  );
}
