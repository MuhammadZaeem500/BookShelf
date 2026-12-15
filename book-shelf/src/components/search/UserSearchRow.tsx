"use client";

import { UserSearchResult } from "@/types";
import FollowButton from "@/components/search/FollowButton";
import { PrivateTag } from "@/components/ui/PrivateTag";
import { avatarColor, initialsOf } from "@/lib/avatar";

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
        <p className="flex items-center gap-1.5 text-sm font-semibold text-ink dark:text-ink min-w-0">
          <span className="truncate">{user.name}</span>
          {user.isPrivate && <PrivateTag />}
        </p>
        <p className="text-xs text-ink-soft truncate">
          {user.username ? `@${user.username} · ` : ""}
          {user.booksRead === null
            ? "Private reading"
            : `${user.booksRead} ${user.booksRead === 1 ? "book" : "books"} read`}
        </p>
        {user.followsYou && (
          <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-subtle text-ink-soft text-[13px] font-semibold">
            Follows you
          </span>
        )}
      </div>

      <FollowButton
        userId={user.id}
        initialFollowing={user.isFollowing}
        initialRequested={user.isRequested}
        isPrivate={user.isPrivate}
        followsYou={user.followsYou}
      />
    </div>
  );
}
