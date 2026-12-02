"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BookMarked, Moon, Settings, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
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

  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted && resolvedTheme === "dark";

  const handleSignOut = () => {
    setIsAvatarModalOpen(false);
    logout();
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-line transition-colors">
      {/* The frosted background is its own layer: a backdrop-filter on the
          header itself would trap the fixed modals and panels inside it. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-canvas/85 backdrop-blur-md"
      />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 md:px-8">
        {/* Brand */}
        <div className="order-1 flex shrink-0 items-center">
          <Link
            href="/"
            aria-label="Bookshelf home"
            className="flex items-center gap-2.5 rounded-xl"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white shadow-sm">
              <BookMarked className="h-5 w-5" />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight text-ink">
              Bookshelf
            </span>
          </Link>

        </div>

        {/* Search Input */}
        <div className="relative order-3 w-full min-w-0 sm:order-2 sm:mx-2 sm:max-w-md sm:flex-1">
          <BookSearchBox variant="navbar" />
        </div>

        {/* Actions: one row for every screen size */}
        <div className="order-2 ml-auto flex shrink-0 items-center gap-1.5 sm:order-3 sm:gap-2">
          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="btn btn-ghost"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>

          <Link
            href="/settings"
            className="btn btn-ghost"
            aria-label="Settings"
          >
            <Settings className="h-5 w-5" />
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsNotificationOpen((prev) => !prev)}
              className="btn btn-ghost relative"
              aria-label={
                unreadCount > 0
                  ? `Notifications, ${unreadCount} unread`
                  : "Notifications"
              }
              aria-expanded={isNotificationOpen}
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-canvas" />
              )}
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
            aria-label="Open account menu"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-accent text-sm font-semibold text-white shadow-sm ring-2 ring-line transition-opacity hover:opacity-90"
          >
            {initials}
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