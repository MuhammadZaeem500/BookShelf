import { UserPlus, Users } from "lucide-react";
import { ActivityItem } from "@/src/types";
import { avatarColor, initialsOf } from "@/src/app/lib/avatar";
import { formatTimeAgo } from "@/src/app/lib/activity";

// One entry in "My Activity" about following: someone I followed, or someone
// who started following me.
export default function FollowActivityRow({ item }: { item: ActivityItem }) {
  const iFollowed = item.type === "FOLLOW_SENT";
  const name = item.metadata?.personName || "A reader";
  const username = item.metadata?.personUsername;
  const Icon = iFollowed ? UserPlus : Users;

  return (
    <div className="p-4 sm:p-5 flex items-center gap-4 hover:bg-subtle/40 transition-colors">
      <div className="relative shrink-0">
        <div
          className="w-12 h-12 rounded-full text-white font-bold text-sm flex items-center justify-center shadow-xs"
          style={{ backgroundColor: avatarColor(item.metadata?.personId || name) }}
          aria-hidden="true"
        >
          {initialsOf(name)}
        </div>
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-surface border border-line">
          <Icon className="w-3 h-3 text-accent" />
        </span>
      </div>

      <div className="min-w-0 space-y-0.5">
        <span className="text-[13px] font-bold tracking-widest text-muted uppercase">
          {iFollowed ? "You followed" : "New follower"}
        </span>
        <p className="font-serif font-bold text-base text-ink leading-tight truncate">
          {name}
        </p>
        {username && <p className="text-xs text-ink-soft">@{username}</p>}
        <p className="text-[13px] text-muted pt-1">
          {formatTimeAgo(item.createdAt)}
        </p>
      </div>
    </div>
  );
}
