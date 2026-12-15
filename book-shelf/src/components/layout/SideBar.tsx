"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Settings } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { isNavActive, navItems } from "@/components/layout/navItems";
import ProfileAvatarModal from "@/components/profile/ProfileAvatarModal";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  useEffect(() => {
    const syncUnreadCount = (event: Event) => {
      const count = (event as CustomEvent<number>).detail;
      if (Number.isFinite(count)) setUnreadCount(Math.max(0, count));
    };
    window.addEventListener("notifications:unread-count", syncUnreadCount);
  return () => window.removeEventListener("notifications:unread-count", syncUnreadCount);
  }, []);

  const displayName = user?.name || user?.email?.split("@")[0] || "User";
  const rawUsername =
    user?.username || displayName.toLowerCase().replace(/\s+/g, "");
  const username = rawUsername.startsWith("@") ? rawUsername : `@${rawUsername}`;
  const bookCount = user?.bookCount ?? user?._count?.books ?? 0;

  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";

  const settingsClass = (collapsed
    ? "hidden min-h-11 items-center justify-center rounded-xl px-2 py-2.5 text-sm font-medium transition-colors lg:flex "
    : "hidden min-h-11 items-center gap-3.5 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors lg:flex ") +
    (pathname === "/settings" ? "border border-accent bg-transparent text-accent" : "border border-transparent bg-transparent text-ink-soft hover:bg-current/5 hover:text-ink");

  return (
    <>
      {/* Bottom navigation for phones and tablets: every page. Under 540px
          only the current tab shows its name, so eight tabs still fit. */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-line bg-surface px-1 py-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_0_var(--border-subtle)] lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = isNavActive(pathname, item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-[44px] min-w-0 flex-1 items-center justify-center rounded-xl p-1.5 transition-colors ${
                isActive
                  ? "border border-accent bg-transparent text-accent"
                  : "border border-transparent text-muted hover:text-ink"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {item.href === "/notifications" && unreadCount > 0 && (
                <span
                  aria-label={`${unreadCount} unread`}
                  className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-surface"
                />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Desktop Left Sidebar */}
      <aside className={`sticky top-16.25 left-0 bottom-0 z-30 hidden h-[calc(100dvh-65px)] shrink-0 flex-col justify-between border-r border-shell-border bg-transparent transition-[width] duration-200 lg:flex ${collapsed ? "w-20 lg:w-32" : "w-52 lg:w-64"}`}>
        {/* Scrolls on short windows so the account card below always stays in view */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          <button type="button" onClick={() => setCollapsed((value) => !value)} aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="btn btn-ghost flex min-h-9 w-full min-w-0 max-w-full items-center justify-center gap-2 overflow-hidden rounded-full !bg-transparent px-2 py-2 text-xs font-semibold hover:!bg-black/[0.04] dark:hover:!bg-white/[0.06] lg:flex"><span className="shrink-0">{collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}</span><span className="min-w-0 max-w-full truncate whitespace-nowrap">{collapsed ? "Expand" : "Collapse sidebar"}</span></button>
          <nav className="flex flex-col gap-1.5 pt-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isNavActive(pathname, item.href);

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`group flex min-h-11 items-center justify-between rounded-xl py-2.5 text-sm font-medium transition-colors ${
                    collapsed ? "justify-center px-2" : item.href === "/recommended-for-you" ? "px-3" : "px-4"
                  } ${
                    isActive
                      ? "border border-accent bg-transparent text-accent"
                      : "border border-transparent bg-transparent text-ink-soft hover:bg-current/5 hover:text-ink"
                  }`}
                >
                  <div
                    className={`flex min-w-0 items-center ${
                        collapsed ? "justify-center" : item.href === "/recommended-for-you" || item.href === "/notifications" ? "flex-1 gap-2" : "gap-3.5"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${
                        isActive ? "text-accent" : "text-muted"
                      }`}
                    />
                    <span className={collapsed ? "sr-only" : item.href === "/recommended-for-you" || item.href === "/notifications" ? "whitespace-nowrap" : undefined}>{item.label}</span>
                  </div>

                  {item.href === "/notifications" && unreadCount > 0 && (
                    <span className={(collapsed ? "absolute right-2 top-2 " : "mr-2 ") + "shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-semibold leading-none text-accent"}>
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}

                </Link>
              );
            })}
            <Link
              href="/settings"
              aria-label="Settings"
              aria-current={pathname === "/settings" ? "page" : undefined}
              className={settingsClass}
            >
              <Settings
                className={`h-5 w-5 ${
                  pathname === "/settings" ? "text-accent" : "text-muted"
                }`}
              />
              <span className={collapsed ? "sr-only" : "whitespace-nowrap"}>Settings</span>
            </Link>
          </nav>
        </div>

        {/* User Card */}
        <div className="shrink-0 space-y-3 border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => setIsAvatarModalOpen(true)} aria-label="Open account menu" title="Open account menu" className={`flex w-full min-w-0 items-center gap-3 rounded-xl px-2 pt-2 text-left hover:bg-current/5 ${collapsed ? "justify-center" : ""}`}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-sm font-semibold text-on-accent shadow-sm">
              {user?.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : initials}
            </span>
            <span className={collapsed ? "sr-only" : "flex min-w-0 flex-col"}>
              <span className="truncate text-sm font-semibold text-ink">{displayName}</span>
              <span className="truncate text-xs text-muted">{username} · {bookCount} {bookCount === 1 ? "book" : "books"}</span>
            </span>
          </button>
          <ProfileAvatarModal isOpen={isAvatarModalOpen} onClose={() => setIsAvatarModalOpen(false)} onSignOut={() => { setIsAvatarModalOpen(false); logout(); }} onAddAccount={() => { setIsAvatarModalOpen(false); router.push("/auth/sign-up"); }} userName={displayName} userEmail={user?.email || ""} />
        </div>
      </aside>
    </>
  );
}
