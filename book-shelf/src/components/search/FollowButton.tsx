"use client";

import { useEffect, useState } from "react";
import { Check, Clock, Loader2, UserPlus } from "lucide-react";
import { useFollowUserMutation, useUnfollowUserMutation } from "@/store/api/apiSlice";
import { notifyFollowingUpdated } from "@/lib/events";

type FollowRelation = "none" | "requested" | "following";

interface FollowButtonProps {
  userId: string;
  initialFollowing: boolean;
  // A follow request to a private profile is waiting for them to accept
  initialRequested?: boolean;
  // Private profiles take a request instead of an instant follow
  isPrivate?: boolean;
  // They already follow you, so the button reads "Follow back"
  followsYou?: boolean;
}

function relationFor(following: boolean, requested: boolean): FollowRelation {
  if (following) return "following";
  if (requested) return "requested";
  return "none";
}

function labelFor(relation: FollowRelation, followsYou: boolean): string {
  if (relation === "following") return "Following";
  if (relation === "requested") return "Requested";
  return followsYou ? "Follow back" : "Follow";
}

function RelationIcon({ relation }: { relation: FollowRelation }) {
  if (relation === "following") return <Check className="w-3.5 h-3.5" />;
  if (relation === "requested") return <Clock className="w-3.5 h-3.5" />;
  return <UserPlus className="w-3.5 h-3.5" />;
}

// Follow / unfollow another reader. A private profile shows "Requested" until
// it accepts. Updates instantly and rolls back if the server rejects it.
export default function FollowButton({
  userId,
  initialFollowing,
  initialRequested = false,
  isPrivate = false,
  followsYou = false,
}: FollowButtonProps) {
  const [relation, setRelation] = useState<FollowRelation>(() =>
    relationFor(initialFollowing, initialRequested),
  );
  const [followUser] = useFollowUserMutation();
  const [unfollowUser] = useUnfollowUserMutation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Adopt fresher data when a new search response disagrees with this row
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRelation(relationFor(initialFollowing, initialRequested));
  }, [initialFollowing, initialRequested]);

  const active = relation !== "none";

  const toggle = async () => {
    if (busy) return;
    const previous = relation;
    setBusy(true);
    setError(null);
    try {
      if (active) {
        // Unfollow, or cancel a pending request
        setRelation("none");
        await unfollowUser(userId).unwrap();
      } else {
        setRelation(isPrivate ? "requested" : "following");
        const res = await followUser(userId).unwrap();
        // The server decides the final state, so trust its answer
        setRelation(res?.status === "PENDING" ? "requested" : "following");
      }
      notifyFollowingUpdated();
    } catch (err: unknown) {
      setRelation(previous);
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const label = labelFor(relation, followsYou);

  return (
    <div className="flex flex-col items-end gap-1 shrink-0">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={active}
        title={relation === "requested" ? "Cancel follow request" : undefined}
        className={`inline-flex min-h-9 max-w-full shrink-0 items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-semibold transition-colors disabled:opacity-60 cursor-pointer ${
          active
            ? "border border-line bg-surface hover:bg-subtle text-ink-soft"
            : "bg-accent hover:bg-accent-hover text-on-accent"
        }`}
      >
        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RelationIcon relation={relation} />}
        {label}
      </button>
      {error && (
        <p className="text-[13px] text-danger max-w-36 text-right">{error}</p>
      )}
    </div>
  );
}
