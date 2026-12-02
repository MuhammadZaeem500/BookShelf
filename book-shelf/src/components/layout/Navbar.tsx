"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Book, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import ProfileAvatarModal from "@/src/components/profile/ProfileAvatarModal";
import NotificationDropdown from "@/src/components/layout/NotificationDropdown";
import BookSearchBox from "@/src/components/search/BookSearchBox";
import { useAuth } from "@/src/app/context/AuthContext";

export default function Navbar() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const userName = user?.name || user?.email?.split("@")[0] || "Book Reader";
  const userEmail = user?.email || "";

  const initials =
    userName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";

  const avatarUrl = null;

  const handleSignOut = () => {
    setIsAvatarModalOpen(false);
    logout();
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-[#FAF7F2] dark:bg-[#1D1A18] border-b border-[#E8E0D5] dark:border-[#2E2926] px-4 py-3 md:px-8 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between w-full sm:w-auto gap-4">
          <div className="flex items-center gap-3 shrink-0 cursor-pointer" onClick={() => router.push("/")}>
            <div className="bg-[#C85A2B] text-white p-2 rounded-xl">
              <Book className="w-5 h-5" />
            </div>
            <span className="font-serif font-bold text-xl text-[#1A1817] dark:text-[#F5F2EB]">
              Bookshelf
            </span>
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center gap-2 shrink-0 sm:hidden">
            <Link
              href="/settings"
              className="p-2.5 rounded-full bg-[#F2EAE0]/80 hover:bg-[#EFE3D8] text-[#524B45] transition-colors focus:outline-none cursor-pointer"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setIsNotificationOpen((prev) => !prev)}
                className="relative p-2.5 rounded-full bg-[#F2EAE0]/80 hover:bg-[#EFE3D8] text-[#524B45] transition-colors focus:outline-none cursor-pointer"
                aria-label="Notifications"
              >
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-[#C85A2B] text-white text-[9px] font-bold rounded-full ring-2 ring-[#FBF8F3] flex items-center justify-center">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
              </button>
              <NotificationDropdown
                isOpen={isNotificationOpen}
                onClose={() => setIsNotificationOpen(false)}
                onUnreadCountChange={setUnreadCount}
              />
            </div>

            <button
              type="button"
              onClick={() => setIsAvatarModalOpen(true)}
              className="w-10 h-10 rounded-full bg-[#C85A2B] text-white font-bold flex items-center justify-center text-sm shadow-sm hover:opacity-90 transition-opacity focus:outline-none ring-2 ring-[#F2EAE0] cursor-pointer overflow-hidden relative"
            >
              {avatarUrl ? (
                <Image
                  src={avatarUrl}
                  alt={userName}
                  fill
                  className="object-cover"
                />
              ) : (
                initials
              )}
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:flex-1 sm:max-w-md sm:mx-2">
          <BookSearchBox variant="navbar" />
        </div>

        {/* Desktop Actions */}
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          <Link
            href="/settings"
            className="p-2.5 rounded-full bg-[#F2EAE0]/80 hover:bg-[#EFE3D8] text-[#524B45] transition-colors focus:outline-none cursor-pointer"
            aria-label="Settings"
          >
            <Settings className="w-5 h-5" />
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsNotificationOpen((prev) => !prev)}
              className="relative p-2.5 rounded-full bg-[#F2EAE0]/80 hover:bg-[#EFE3D8] text-[#524B45] transition-colors focus:outline-none cursor-pointer"
              aria-label="Notifications"
            >
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-[#C85A2B] text-white text-[9px] font-bold rounded-full ring-2 ring-[#FBF8F3] flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth={1.8}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
            </button>

            <NotificationDropdown
              isOpen={isNotificationOpen}
              onClose={() => setIsNotificationOpen(false)}
              onUnreadCountChange={setUnreadCount}
            />
          </div>

          <button
            type="button"
            onClick={() => setIsAvatarModalOpen(true)}
            className="w-10 h-10 rounded-full bg-[#C85A2B] text-white font-bold flex items-center justify-center text-sm shadow-sm hover:opacity-90 transition-opacity focus:outline-none ring-2 ring-[#F2EAE0] cursor-pointer overflow-hidden relative"
          >
            {avatarUrl ? (
              <Image
                src={avatarUrl}
                alt={userName}
                fill
                className="object-cover"
              />
            ) : (
              initials
            )}
          </button>
        </div>
      </div>

      <ProfileAvatarModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        onSignOut={handleSignOut}
        onAddAccount={() => router.push("/auth/sign-up")}
        userName={userName}
        userEmail={userEmail}
      />
    </header>
  );
}