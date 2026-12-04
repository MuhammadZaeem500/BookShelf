"use client";

import React from "react";
import Link from "next/link";
import { Edit3, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { ProfileHeaderProps } from "@/src/types";
import ProfileAvatarPicker from "@/src/components/profile/ProfileAvatarPicker";

export default function ProfileHeader({
  name,
  handle,
  avatarInitials,
  bio,
  stats,
}: ProfileHeaderProps) {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <ProfileAvatarPicker name={name || avatarInitials || "Book Reader"} sizeClassName="h-20 w-20" showActions={false} />

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/profile/edit")}
            className="flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-subtle"
          >
            <Edit3 className="w-3.5 h-3.5 text-ink-soft" />
            Edit Profile
          </button>
          
          {/* Settings link for both Mobile and Desktop */}
          <Link
            href="/settings"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-surface p-2 text-ink-soft transition-colors hover:bg-subtle"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="space-y-1.5">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink">
          {name || "Book Reader"}
        </h1>
        <p className="text-xs text-muted font-medium">
          {handle || "@reader"}
        </p>
        <p className="text-xs sm:text-sm text-ink-soft max-w-2xl leading-relaxed">
          {bio || "No bio added yet."}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Books Read", value: stats?.booksRead ?? 0 },
          { label: "Reading", value: stats?.reading ?? 0 },
          { label: "Want to Read", value: stats?.wantToRead ?? 0 },
          { label: "Reviews", value: stats?.reviews ?? 0 },
        ].map((stat, i) => (
          <div
            key={i}
            className="bg-surface border border-line rounded-2xl p-4 text-center space-y-0.5"
          >
            <span className="block font-serif font-bold text-xl sm:text-2xl text-ink">
              {stat.value}
            </span>
            <span className="text-[13px] text-ink-soft">{stat.label}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-soft">
        <p>
          <strong className="text-ink font-bold">
            {stats?.friends ?? 0}
          </strong>{" "}
          Friends
        </p>
        <p>
          <strong className="text-ink font-bold">
            {stats?.followers ?? 0}
          </strong>{" "}
          Followers
        </p>
        <p>
          <strong className="text-ink font-bold">
            {stats?.following ?? 0}
          </strong>{" "}
          Following
        </p>
      </div>
    </div>
  );
}
