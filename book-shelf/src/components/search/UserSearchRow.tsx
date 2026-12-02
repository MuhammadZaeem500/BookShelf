"use client";

import { UserSearchResult } from "@/src/types";
import FollowButton from "@/src/components/search/FollowButton";
import { avatarColor, initialsOf } from "@/src/app/lib/avatar";

// One reader in the search dropdown: avatar, name, a little context, and a
// follow button.
export default function UserSearchRow({ user }: { user: UserSearchResult }) {
  return (
    <div className="flex items-center gap-3 p-3">
      <div
        className="w-11 h-11 rounded-full text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm"
        style={{ backgroundColor: avatarColor(user.id) }}
        aria-hidden="true"
      >
        {initialsOf(user.name)}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-[#1A1817] dark:text-[#F5F2EB] truncate">
          {user.name}
        </p>
        <p className="text-xs text-[#736B63] truncate">
          {user.username ? `@${user.username} · ` : ""}
          {user.booksRead} {user.booksRead === 1 ? "book" : "books"} read
        </p>
        {user.followsYou && (
          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-[#EFE8DF] text-[#524B45] text-[10px] font-semibold">
            Follows you
          </span>
        )}
      </div>

      <FollowButton
        userId={user.id}
        initialFollowing={user.isFollowing}
        followsYou={user.followsYou}
      />
    </div>
  );
}
