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
    <div className="p-4 sm:p-5 flex items-center gap-4 hover:bg-[#F2EDE5]/40 transition-colors">
      <div className="relative shrink-0">
        <div
          className="w-12 h-12 rounded-full text-white font-bold text-sm flex items-center justify-center shadow-xs"
          style={{ backgroundColor: avatarColor(item.metadata?.personId || name) }}
          aria-hidden="true"
        >
          {initialsOf(name)}
        </div>
        <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-white border border-[#E8E0D5]">
          <Icon className="w-3 h-3 text-[#C85A2B]" />
        </span>
      </div>

      <div className="min-w-0 space-y-0.5">
        <span className="text-[10px] font-bold tracking-widest text-[#8C837A] uppercase">
          {iFollowed ? "You followed" : "New follower"}
        </span>
        <p className="font-serif font-bold text-base text-[#1A1817] leading-tight truncate">
          {name}
        </p>
        {username && <p className="text-xs text-[#736B63]">@{username}</p>}
        <p className="text-[11px] text-[#8C837A] pt-1">
          {formatTimeAgo(item.createdAt)}
        </p>
      </div>
    </div>
  );
}
