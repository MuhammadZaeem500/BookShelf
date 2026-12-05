"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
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
  useEffect(() => {
    const syncUnreadCount = (event: Event) => {
      const count = (event as CustomEvent<number>).detail;
      if (Number.isFinite(count)) setUnreadCount(Math.max(0, count));
    };
    window.addEventListener("notifications:unread-count", syncUnreadCount);
    return () => window.removeEventListener("notifications:unread-count", syncUnreadCount);
  }, []);
  const handleUnreadCountChange = useCallback((count: number) => {
    setUnreadCount(count);
    window.dispatchEvent(new CustomEvent("notifications:unread-count", { detail: count }));
  }, []);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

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
  const isDark = mounted && resolvedTheme === "dark";

  const handleSignOut = () => {
    setIsAvatarModalOpen(false);
    logout();
  };

  return (
    <header className="sticky top-0 z-50 w-full min-w-0 overflow-x-hidden border-b border-shell-border pt-[env(safe-area-inset-top)] transition-colors">
      {/* The frosted background is its own layer: a backdrop-filter on the
          header itself would trap the fixed modals and panels inside it. */}
      <div
        aria-hidden="true"
        className="liquid-glass-bar absolute inset-0 -z-10 bg-canvas/90 backdrop-blur-md"
      />
      <div className="mx-auto flex min-w-0 max-w-7xl flex-wrap items-center gap-x-2 gap-y-2 px-2 py-2.5 sm:gap-x-3 sm:px-4 md:px-8">
        {/* Brand */}
        <div className="order-1 flex shrink-0 items-center">
          <Link
            href="/home"
            aria-label="Bookshelf home"
            className="flex min-w-0 items-center gap-1.5 rounded-xl sm:gap-2.5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent text-on-accent shadow-sm sm:h-9 sm:w-9">
              <BookMarked className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <span className="truncate font-serif text-base font-semibold tracking-tight text-ink sm:text-xl">
              Bookshelf
            </span>
          </Link>

        </div>

        {/* Search Input */}
        <div className="relative order-3 w-full min-w-0 sm:order-2 sm:mx-2 sm:max-w-md sm:flex-1">
          <BookSearchBox variant="navbar" />
        </div>

        {/* Actions: one row for every screen size */}
        <div className="liquid-glass order-2 ml-auto flex max-w-[calc(100vw-2.5rem)] shrink-0 items-center gap-0 rounded-full border border-line px-0.5 py-1 sm:gap-2 sm:px-1.5">
          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="btn btn-ghost h-9 w-9 shrink-0 rounded-full p-1.5"
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsAvatarModalOpen(true)}
            aria-label="Open account menu"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full bg-accent text-[11px] font-semibold text-on-accent shadow-sm ring-2 ring-line transition-opacity hover:opacity-90 sm:h-9 sm:w-9 sm:text-sm"
          >
            {user?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
            ) : mounted ? initials : "U"}
          </button>

          <Link
            href="/settings"
            className="btn btn-ghost h-9 w-9 shrink-0 rounded-full p-1.5"
            aria-label="Settings"
          >
            <Settings className="h-5 w-5" />
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsNotificationOpen((prev) => !prev)}
              className="btn btn-ghost relative h-9 w-9 shrink-0 rounded-full p-1.5"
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
              onUnreadCountChange={handleUnreadCountChange}
            />
          </div>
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
